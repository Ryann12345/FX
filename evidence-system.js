// 证据系统 - 管理证据的发现、验证和逻辑关系

class EvidenceSystem {
    constructor() {
        this.evidences = GameData.evidences;
    }

    // 获取所有证据数据
    getAllEvidences() {
        return this.evidences;
    }

    // 获取证据数据
    getEvidence(evidenceId) {
        return this.evidences[evidenceId] || null;
    }

    // 获取已发现的证据
    getDiscoveredEvidences() {
        const state = stateMachine.getState();
        const discoveredIds = state.evidence.discovered;
        
        return discoveredIds.map(evidenceId => ({
            id: evidenceId,
            ...this.getEvidence(evidenceId),
            status: this.getEvidenceStatus(evidenceId)
        }));
    }

    // 获取已验证的证据
    getVerifiedEvidences() {
        const state = stateMachine.getState();
        const verifiedIds = state.evidence.verified;
        
        return verifiedIds.map(evidenceId => ({
            id: evidenceId,
            ...this.getEvidence(evidenceId),
            status: 'verified'
        }));
    }

    // 获取有争议的证据
    getDisputedEvidences() {
        const state = stateMachine.getState();
        const disputedIds = state.evidence.disputed;
        
        return disputedIds.map(evidenceId => ({
            id: evidenceId,
            ...this.getEvidence(evidenceId),
            status: 'disputed'
        }));
    }

    // 获取证据状态
    getEvidenceStatus(evidenceId) {
        return stateMachine.getEvidenceStatus(evidenceId);
    }

    // 发现证据
    discoverEvidence(evidenceId) {
        const evidence = this.getEvidence(evidenceId);
        if (!evidence) {
            return {
                success: false,
                message: '证据不存在。'
            };
        }

        if (stateMachine.discoverEvidence(evidenceId)) {
            return {
                success: true,
                evidence: evidence,
                message: `你发现了证据：${evidence.name}\n${evidence.description}`
            };
        }

        return {
            success: false,
            message: '你已经发现了这个证据。'
        };
    }

    // 验证证据
    verifyEvidence(evidenceId) {
        const evidence = this.getEvidence(evidenceId);
        if (!evidence) {
            return {
                success: false,
                message: '证据不存在。'
            };
        }

        // 检查证据是否为假证据
        if (evidence.isFake === true) {
            return {
                success: false,
                evidence: evidence,
                isFake: true,
                message: `经过仔细调查，你发现"${evidence.name}"是假证据！\n${evidence.fakeExplanation}`
            };
        }

        // 检查是否有依赖的证据
        if (evidence.dependencies && evidence.dependencies.length > 0) {
            const missingDependencies = evidence.dependencies.filter(depId => 
                this.getEvidenceStatus(depId) !== 'verified'
            );

            if (missingDependencies.length > 0) {
                const missingNames = missingDependencies.map(id => this.getEvidence(id)?.name || id).join('、');
                return {
                    success: false,
                    message: `需要先验证以下证据才能验证${evidence.name}：${missingNames}`
                };
            }
        }

        if (stateMachine.verifyEvidence(evidenceId)) {
            // 自动发现互斥证据
            if (evidence.supports && evidence.supports.length > 0) {
                evidence.supports.forEach(supportedId => {
                    if (this.getEvidenceStatus(supportedId) === 'undiscovered') {
                        this.discoverEvidence(supportedId);
                    }
                });
            }

            return {
                success: true,
                evidence: evidence,
                isFake: false,
                message: `你验证了证据：${evidence.name}\n这个证据是真实的。`
            };
        }

        return {
            success: false,
            message: '无法验证这个证据。'
        };
    }

    // 争议证据
    disputeEvidence(evidenceId) {
        const evidence = this.getEvidence(evidenceId);
        if (!evidence) {
            return {
                success: false,
                message: '证据不存在。'
            };
        }

        if (stateMachine.disputeEvidence(evidenceId)) {
            return {
                success: true,
                evidence: evidence,
                message: `你对证据"${evidence.name}"提出了争议。`
            };
        }

        return {
            success: false,
            message: '无法争议这个证据。'
        };
    }

    // 检查证据是否为假
    isFakeEvidence(evidenceId) {
        const evidence = this.getEvidence(evidenceId);
        return evidence && evidence.isFake === true;
    }

    // 获取证据的依赖关系
    getEvidenceDependencies(evidenceId) {
        const evidence = this.getEvidence(evidenceId);
        if (!evidence) return [];

        return evidence.dependencies || [];
    }

    // 获取证据的互斥关系
    getEvidenceContradicts(evidenceId) {
        const evidence = this.getEvidence(evidenceId);
        if (!evidence) return [];

        return evidence.contradicts || [];
    }

    // 获取证据的支持关系
    getEvidenceSupports(evidenceId) {
        const evidence = this.getEvidence(evidenceId);
        if (!evidence) return [];

        return evidence.supports || [];
    }

    // 检查两个证据是否矛盾
    areContradictory(evidenceId1, evidenceId2) {
        const contradicts1 = this.getEvidenceContradicts(evidenceId1);
        const contradicts2 = this.getEvidenceContradicts(evidenceId2);

        return contradicts1.includes(evidenceId2) || contradicts2.includes(evidenceId1);
    }

    // 检查两个证据是否互相支持
    areSupportive(evidenceId1, evidenceId2) {
        const supports1 = this.getEvidenceSupports(evidenceId1);
        const supports2 = this.getEvidenceSupports(evidenceId2);

        return supports1.includes(evidenceId2) || supports2.includes(evidenceId1);
    }

    // 获取矛盾的证据对
    getContradictoryPairs() {
        const discovered = this.getDiscoveredEvidences();
        const pairs = [];

        for (let i = 0; i < discovered.length; i++) {
            for (let j = i + 1; j < discovered.length; j++) {
                if (this.areContradictory(discovered[i].id, discovered[j].id)) {
                    pairs.push({
                        evidence1: discovered[i],
                        evidence2: discovered[j]
                    });
                }
            }
        }

        return pairs;
    }

    // 获取支持的证据链
    getSupportChain(evidenceId) {
        const chain = [];
        const visited = new Set();

        const traverse = (id) => {
            if (visited.has(id)) return;
            visited.add(id);

            const evidence = this.getEvidence(id);
            if (evidence) {
                chain.push(evidence);

                if (evidence.supports) {
                    evidence.supports.forEach(supportedId => {
                        traverse(supportedId);
                    });
                }
            }
        };

        traverse(evidenceId);
        return chain;
    }

    // 分析证据可信度
    analyzeEvidenceCredibility(evidenceId) {
        const evidence = this.getEvidence(evidenceId);
        if (!evidence) return null;

        let credibility = 0.5; // 初始可信度50%

        // 检查真实性标记
        if (evidence.isFake === true) {
            credibility = 0;
        } else if (evidence.isFake === false && evidence.authenticity === 'verified') {
            credibility = 1;
        }

        // 检查状态
        const status = this.getEvidenceStatus(evidenceId);
        if (status === 'verified') {
            credibility = Math.min(credibility + 0.3, 1);
        } else if (status === 'disputed') {
            credibility = Math.max(credibility - 0.2, 0);
        }

        // 检查依赖
        const dependencies = this.getEvidenceDependencies(evidenceId);
        const verifiedDependencies = dependencies.filter(depId => 
            this.getEvidenceStatus(depId) === 'verified'
        );

        if (dependencies.length > 0) {
            if (verifiedDependencies.length === dependencies.length) {
                credibility += 0.1;
            } else {
                credibility -= 0.1;
            }
        }

        // 检查矛盾
        const contradicts = this.getEvidenceContradicts(evidenceId);
        const verifiedContradicts = contradicts.filter(contId => 
            this.getEvidenceStatus(contId) === 'verified'
        );

        if (verifiedContradicts.length > 0) {
            credibility -= 0.3 * verifiedContradicts.length;
        }

        return {
            evidenceId: evidenceId,
            evidence: evidence,
            credibility: Math.max(0, Math.min(1, credibility)),
            status: status,
            dependencies: dependencies,
            contradicts: contradicts,
            supports: this.getEvidenceSupports(evidenceId)
        };
    }

    // 获取所有证据的可信度分析
    getAllCredibilityAnalysis() {
        const discovered = this.getDiscoveredEvidences();
        return discovered.map(e => this.analyzeEvidenceCredibility(e.id));
    }

    // 检查证据是否满足条件
    checkEvidenceCondition(evidenceId, condition) {
        const status = this.getEvidenceStatus(evidenceId);
        
        switch (condition) {
            case 'discovered':
                return status !== 'undiscovered';
            case 'verified':
                return status === 'verified';
            case 'disputed':
                return status === 'disputed';
            case 'unverified':
                return status === 'unverified';
            case 'fake':
                return this.isFakeEvidence(evidenceId);
            default:
                return status !== 'undiscovered';
        }
    }

    // 标记证据为已验证
    markAsVerified(evidenceId) {
        return stateMachine.verifyEvidence(evidenceId);
    }

    // 获取选中的证据
    getSelectedEvidence() {
        const state = stateMachine.getState();
        const evidenceId = state.evidence.selectedEvidence;
        if (evidenceId) {
            return this.getEvidence(evidenceId);
        }
        return null;
    }

    // 选中证据
    selectEvidence(evidenceId) {
        const status = this.getEvidenceStatus(evidenceId);
        if (status !== 'undiscovered') {
            stateMachine.updateState('evidence.selectedEvidence', evidenceId);
            return {
                success: true,
                evidence: this.getEvidence(evidenceId),
                message: `你选中了证据：${this.getEvidence(evidenceId)?.name}`
            };
        }
        return {
            success: false,
            message: '你还没有发现这个证据。'
        };
    }

    // 取消选中
    deselectEvidence() {
        stateMachine.updateState('evidence.selectedEvidence', null);
        return {
            success: true,
            message: '你取消了证据选择。'
        };
    }

    // 添加证据备注
    addEvidenceNote(evidenceId, note) {
        const state = stateMachine.getState();
        if (!state.evidence.notes) {
            state.evidence.notes = {};
        }
        state.evidence.notes[evidenceId] = note;
        stateMachine.updateState('evidence.notes', { ...state.evidence.notes });
        
        return {
            success: true,
            message: '你添加了备注。'
        };
    }

    // 获取证据备注
    getEvidenceNote(evidenceId) {
        const state = stateMachine.getState();
        return state.evidence.notes?.[evidenceId] || null;
    }

    // 统计证据信息
    getEvidenceStats() {
        const discovered = this.getDiscoveredEvidences();
        const verified = this.getVerifiedEvidences();
        const disputed = this.getDisputedEvidences();
        const fake = discovered.filter(e => this.isFakeEvidence(e.id));

        return {
            total: Object.keys(this.evidences).length,
            discovered: discovered.length,
            verified: verified.length,
            disputed: disputed.length,
            fake: fake.length,
            unverified: discovered.length - verified.length - disputed.length
        };
    }
}

// 创建全局证据系统实例
const evidenceSystem = new EvidenceSystem();

// 浏览器环境挂载到window
if (typeof window !== 'undefined') {
    window.evidenceSystem = evidenceSystem;
    window.EvidenceSystem = EvidenceSystem;
}