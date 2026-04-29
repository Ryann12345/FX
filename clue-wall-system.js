// 线索墙系统 - 管理线索节点和连接推理

class ClueWallSystem {
    constructor() {
        this.clueWallData = GameData.clueWall;
        this.selectedNodes = [];
    }

    // 获取所有线索节点
    getAllNodes() {
        return this.clueWallData.nodes;
    }

    // 获取节点数据
    getNode(nodeId) {
        return this.clueWallData.nodes[nodeId] || null;
    }

    // 获取所有连接
    getAllConnections() {
        return this.clueWallData.connections;
    }

    // 获取已发现的节点
    getDiscoveredNodes() {
        const state = stateMachine.getState();
        const discoveredIds = state.clueWall.nodesDiscovered;
        const allNodes = this.getAllNodes();

        const discovered = [];
        for (const nodeId in allNodes) {
            const node = allNodes[nodeId];
            
            // 检查是否已发现
            let isDiscovered = discoveredIds.includes(nodeId);
            
            // 如果节点需要特定证据，检查证据是否已发现
            if (node.evidenceRequired) {
                const evidenceStatus = evidenceSystem.getEvidenceStatus(node.evidenceRequired);
                isDiscovered = evidenceStatus !== 'undiscovered';
            }

            if (isDiscovered) {
                discovered.push({
                    id: nodeId,
                    ...node,
                    isSelected: this.selectedNodes.includes(nodeId)
                });
            }
        }

        return discovered;
    }

    // 发现节点
    discoverNode(nodeId) {
        const node = this.getNode(nodeId);
        if (!node) {
            return {
                success: false,
                message: '节点不存在。'
            };
        }

        // 检查是否有证据要求
        if (node.evidenceRequired) {
            const status = evidenceSystem.getEvidenceStatus(node.evidenceRequired);
            if (status === 'undiscovered') {
                const evidence = evidenceSystem.getEvidence(node.evidenceRequired);
                return {
                    success: false,
                    message: `需要先发现证据：${evidence?.name || node.evidenceRequired}`
                };
            }
        }

        if (stateMachine.discoverClueNode(nodeId)) {
            return {
                success: true,
                node: node,
                message: `你发现了新的线索：${node.name}`
            };
        }

        return {
            success: false,
            message: '这个节点已经被发现了。'
        };
    }

    // 基于证据自动发现相关节点
    autoDiscoverNodesFromEvidence(evidenceId) {
        const discovered = [];
        const allNodes = this.getAllNodes();

        for (const nodeId in allNodes) {
            const node = allNodes[nodeId];
            if (node.evidenceRequired === evidenceId) {
                const result = this.discoverNode(nodeId);
                if (result.success) {
                    discovered.push(result);
                }
            }
        }

        return discovered;
    }

    // 选择节点
    selectNode(nodeId) {
        const discoveredNodes = this.getDiscoveredNodes();
        const isDiscovered = discoveredNodes.some(n => n.id === nodeId);

        if (!isDiscovered) {
            return {
                success: false,
                message: '这个节点还没有被发现。'
            };
        }

        // 切换选择状态
        const index = this.selectedNodes.indexOf(nodeId);
        if (index !== -1) {
            this.selectedNodes.splice(index, 1);
            return {
                success: true,
                node: this.getNode(nodeId),
                selected: false,
                message: `你取消选择了：${this.getNode(nodeId)?.name}`
            };
        } else {
            // 最多选择2个节点
            if (this.selectedNodes.length >= 2) {
                this.selectedNodes.shift();
            }
            this.selectedNodes.push(nodeId);
            return {
                success: true,
                node: this.getNode(nodeId),
                selected: true,
                message: `你选择了：${this.getNode(nodeId)?.name}`
            };
        }
    }

    // 获取选中的节点
    getSelectedNodes() {
        return this.selectedNodes.map(id => ({
            id: id,
            ...this.getNode(id)
        }));
    }

    // 清除选择
    clearSelection() {
        this.selectedNodes = [];
        return {
            success: true,
            message: '你清除了所有选择。'
        };
    }

    // 尝试连接两个节点
    tryConnectNodes(nodeId1, nodeId2) {
        // 检查节点是否都已发现
        const discoveredNodes = this.getDiscoveredNodes();
        const node1 = discoveredNodes.find(n => n.id === nodeId1);
        const node2 = discoveredNodes.find(n => n.id === nodeId2);

        if (!node1 || !node2) {
            return {
                success: false,
                message: '其中一个节点还没有被发现。'
            };
        }

        // 检查是否是同一个节点
        if (nodeId1 === nodeId2) {
            return {
                success: false,
                message: '不能连接同一个节点。'
            };
        }

        // 检查是否已有预设连接
        const connection = this.findConnection(nodeId1, nodeId2);
        
        if (!connection) {
            // 没有预设连接 - 这是错误的推理
            stateMachine.incrementFailedAttempts();
            
            return {
                success: false,
                isCorrect: false,
                message: `"${node1.name}"和"${node2.name}"之间似乎没有明显的联系...\n也许应该重新思考一下。`
            };
        }

        // 检查连接是否已验证
        const state = stateMachine.getState();
        const isAlreadyVerified = state.clueWall.connectionsVerified.some(v => 
            v === `${nodeId1}-${nodeId2}` || v === `${nodeId2}-${nodeId1}`
        );

        if (isAlreadyVerified) {
            return {
                success: true,
                isCorrect: true,
                alreadyVerified: true,
                message: `"${node1.name}"和"${node2.name}"之间的联系已经确认过了。`
            };
        }

        // 验证连接
        stateMachine.verifyConnection(nodeId1, nodeId2);

        // 检查连接的真实性
        let isVerified = false;
        let message = '';

        if (connection.verified === true) {
            // 正确的连接
            isVerified = true;
            message = `没错！"${node1.name}"和"${node2.name}"之间确实有联系！\n这让你对案情有了新的理解。`;

            // 自动发现相邻节点
            this.autoDiscoverAdjacentNodes(nodeId1);
            this.autoDiscoverAdjacentNodes(nodeId2);
        } else if (connection.verified === false) {
            // 错误的连接（假线索）
            message = `你认为"${node1.name}"和"${node2.name}"有联系...\n但仔细想想，这个推论似乎有问题。`;
            stateMachine.incrementFailedAttempts();
        } else {
            // 需要进一步验证
            message = `"${node1.name}"和"${node2.name}"之间可能有联系...\n但你需要更多证据来确认。`;
        }

        // 推进时间
        timeSystem.advanceTime(3);

        return {
            success: true,
            isCorrect: connection.verified === true,
            isVerified: isVerified,
            connection: connection,
            node1: node1,
            node2: node2,
            message: message
        };
    }

    // 查找连接
    findConnection(nodeId1, nodeId2) {
        const connections = this.getAllConnections();
        
        return connections.find(conn => 
            (conn.from === nodeId1 && conn.to === nodeId2) ||
            (conn.from === nodeId2 && conn.to === nodeId1)
        );
    }

    // 自动发现相邻节点
    autoDiscoverAdjacentNodes(nodeId) {
        const node = this.getNode(nodeId);
        if (!node || !node.connectedTo) return;

        for (const adjacentId of node.connectedTo) {
            const adjacentNode = this.getNode(adjacentId);
            if (adjacentNode && !adjacentNode.evidenceRequired) {
                this.discoverNode(adjacentId);
            }
        }
    }

    // 获取已验证的连接
    getVerifiedConnections() {
        const state = stateMachine.getState();
        const verifiedKeys = state.clueWall.connectionsVerified;
        const connections = [];

        for (const key of verifiedKeys) {
            const [from, to] = key.split('-');
            const connection = this.findConnection(from, to);
            if (connection) {
                connections.push({
                    ...connection,
                    verified: true
                });
            }
        }

        return connections;
    }

    // 检查连接是否已验证
    isConnectionVerified(nodeId1, nodeId2) {
        const state = stateMachine.getState();
        const verifiedKeys = state.clueWall.connectionsVerified;
        
        return verifiedKeys.includes(`${nodeId1}-${nodeId2}`) ||
               verifiedKeys.includes(`${nodeId2}-${nodeId1}`);
    }

    // 获取推理进度
    getReasoningProgress() {
        const allNodes = this.getAllNodes();
        const discoveredNodes = this.getDiscoveredNodes();
        const totalConnections = this.getAllConnections().length;
        const verifiedConnections = this.getVerifiedConnections().length;

        // 计算有证据要求的节点数量
        const nodesWithRequirements = Object.values(allNodes).filter(n => n.evidenceRequired).length;
        const discoveredWithRequirements = discoveredNodes.filter(n => n.evidenceRequired).length;

        return {
            totalNodes: Object.keys(allNodes).length,
            discoveredNodes: discoveredNodes.length,
            nodesWithRequirements: nodesWithRequirements,
            discoveredWithRequirements: discoveredWithRequirements,
            totalConnections: totalConnections,
            verifiedConnections: verifiedConnections,
            progressPercentage: Math.round(
                ((discoveredNodes.length / Object.keys(allNodes).length) * 0.5 +
                 (verifiedConnections / Math.max(1, totalConnections)) * 0.5) * 100
            )
        };
    }

    // 重置线索墙
    resetClueWall() {
        this.selectedNodes = [];
        return {
            success: true,
            message: '你重置了线索墙的选择。'
        };
    }

    // 基于当前推理生成提示
    generateHint() {
        const hints = [];
        const discoveredNodes = this.getDiscoveredNodes();
        const verifiedConnections = this.getVerifiedConnections();

        // 提示1：检查未连接的节点
        if (discoveredNodes.length >= 2) {
            const connectedNodeIds = new Set();
            verifiedConnections.forEach(conn => {
                connectedNodeIds.add(conn.from);
                connectedNodeIds.add(conn.to);
            });

            const unconnectedNodes = discoveredNodes.filter(n => !connectedNodeIds.has(n.id));
            if (unconnectedNodes.length >= 2) {
                hints.push({
                    type: 'connection',
                    text: `还有一些线索节点没有建立联系，比如"${unconnectedNodes[0].name}"和"${unconnectedNodes[1].name}"...`
                });
            }
        }

        // 提示2：基于证据发现节点
        const discoveredEvidences = evidenceSystem.getDiscoveredEvidences();
        for (const evidence of discoveredEvidences) {
            const allNodes = this.getAllNodes();
            for (const nodeId in allNodes) {
                const node = allNodes[nodeId];
                if (node.evidenceRequired === evidence.id) {
                    const isDiscovered = discoveredNodes.some(n => n.id === nodeId);
                    if (!isDiscovered) {
                        hints.push({
                            type: 'discovery',
                            text: `证据"${evidence.name}"可能与某个未发现的线索有关...`
                        });
                    }
                }
            }
        }

        // 提示3：尝试连接相邻节点
        if (hints.length === 0 && discoveredNodes.length > 0) {
            const node = discoveredNodes[0];
            if (node.connectedTo && node.connectedTo.length > 0) {
                const nextNodeId = node.connectedTo[0];
                const nextNode = this.getNode(nextNodeId);
                if (nextNode) {
                    hints.push({
                        type: 'suggestion',
                        text: `也许"${node.name}"和某个相关的线索之间有联系...`
                    });
                }
            }
        }

        if (hints.length === 0) {
            hints.push({
                type: 'general',
                text: '继续收集证据，更多的线索会逐渐浮现。'
            });
        }

        return hints[Math.floor(Math.random() * hints.length)];
    }
}

// 创建全局线索墙系统实例
const clueWallSystem = new ClueWallSystem();

// 浏览器环境挂载到window
if (typeof window !== 'undefined') {
    window.clueWallSystem = clueWallSystem;
    window.ClueWallSystem = ClueWallSystem;
}