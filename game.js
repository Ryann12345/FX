// 游戏主控制器 - 协调所有系统

class Game {
    constructor() {
        this.initialized = false;
        this.paused = false;
    }

    // 初始化游戏
    initialize() {
        console.log('时间循环：永恒之夜 - 游戏初始化中...');

        try {
            // 先检查并挂载所有全局变量
            this.ensureGlobals();

            // 检查所有依赖
            console.log('检查依赖...');
            if (!this.checkDependencies()) {
                throw new Error('缺少必要的游戏依赖，请检查控制台输出');
            }

            console.log('依赖检查通过！');

            // 初始化状态机
            console.log('初始化状态机...');
            stateMachine.initialize();

            // 初始化UI（包括事件绑定）
            console.log('初始化UI...');
            uiSystem.initialize();

            this.initialized = true;
            console.log('✅ 游戏初始化完成！');

            // 检查是否有存档
            const latestSave = saveSystem.getLatestSave();
            if (latestSave) {
                console.log('检测到存档:', latestSave.slotName);
            }

        } catch (error) {
            console.error('❌ 游戏初始化失败:', error);
            // 尝试显示错误消息
            try {
                if (typeof uiSystem !== 'undefined') {
                    uiSystem.showModal('初始化失败', 
                        `<div style="color: var(--danger); padding: 10px;">
                            <p><strong>错误:</strong> ${error.message}</p>
                            <p style="font-size: 12px; margin-top: 10px;">请按F12打开控制台查看详细错误信息</p>
                        </div>`,
                        [{ text: '确定', action: () => uiSystem.closeModal(), primary: true }]
                    );
                }
            } catch (e) {
                console.error('无法显示错误消息:', e);
            }
        }
    }

    // 确保所有全局变量已挂载
    ensureGlobals() {
        console.log('确保全局变量已挂载...');
        
        // 检查并确保GameData挂载
        if (typeof window.GameData === 'undefined' && typeof GameData !== 'undefined') {
            window.GameData = GameData;
            console.log('手动挂载 GameData 到 window');
        }
        
        // 其他全局变量由各自的文件负责挂载
        console.log('全局变量检查完成');
    }

    // 检查依赖
    checkDependencies() {
        const required = [
            'GameData',
            'stateMachine',
            'timeSystem',
            'roomSystem',
            'npcSystem',
            'inventorySystem',
            'evidenceSystem',
            'dialogueSystem',
            'interrogateSystem',
            'clueWallSystem',
            'eventSystem',
            'endingSystem',
            'saveSystem',
            'uiSystem'
        ];

        const missing = [];
        for (const dep of required) {
            // 同时检查window属性和全局变量
            const exists = (typeof window[dep] !== 'undefined') || 
                          (typeof eval(dep) !== 'undefined');
            if (!exists) {
                missing.push(dep);
                console.error('缺少依赖:', dep);
            } else {
                console.log('依赖已加载:', dep);
            }
        }

        if (missing.length > 0) {
            console.error('缺少的依赖:', missing);
            return false;
        }

        return true;
    }

    // 游戏主循环
    gameLoop() {
        if (this.paused || !this.initialized) {
            return;
        }

        // 检查时间相关事件
        const time = timeSystem.getCurrentTime();
        const timeEvents = eventSystem.checkTimeEvent(time.hour, time.minute);
        
        timeEvents.forEach(event => {
            const result = eventSystem.triggerEvent(event.id);
            if (result.success) {
                uiSystem.addLog(result.message, 'event');
            }
        });

        // 检查任意行动事件
        const anyActionEvents = eventSystem.checkAnyActionEvent();
        anyActionEvents.forEach(event => {
            eventSystem.triggerEvent(event.id);
        });

        // 继续循环
        requestAnimationFrame(() => this.gameLoop());
    }

    // 暂停游戏
    pause() {
        this.paused = true;
        console.log('游戏已暂停');
    }

    // 恢复游戏
    resume() {
        this.paused = false;
        console.log('游戏已恢复');
        this.gameLoop();
    }

    // 显示错误消息
    showErrorMessage(message) {
        console.error(message);
        uiSystem.addLog(message, 'error');
        
        uiSystem.showModal('错误', 
            `<div style="color: var(--danger); text-align: center; padding: 10px;">
                ${message}
            </div>`,
            [{ text: '确定', action: () => uiSystem.closeModal(), primary: true }]
        );
    }

    // 获取游戏状态
    getGameState() {
        if (!this.initialized) {
            return { initialized: false };
        }

        const state = stateMachine.getState();
        return {
            initialized: true,
            paused: this.paused,
            currentRoom: roomSystem.getCurrentRoom(),
            currentTime: timeSystem.getCurrentTime(),
            cycleCount: state.time.cycleCount,
            inventoryCount: state.inventory.items.length,
            evidenceCount: state.evidence.discovered.length,
            visitedRooms: state.rooms.visited.length,
            totalRooms: Object.keys(GameData.rooms).length,
            failedAttempts: state.progress.failedAttempts,
            unlockedEndings: endingSystem.getUnlockedEndings().length,
            totalEndings: Object.keys(GameData.endings).length
        };
    }

    // 快速保存
    quickSave() {
        const result = saveSystem.quickSave();
        uiSystem.addLog(result.message, 'event');
        return result;
    }

    // 快速读取
    quickLoad() {
        const result = saveSystem.quickLoad();
        
        if (result.success) {
            uiSystem.hideStartScreen();
            uiSystem.updateAllUI();
            uiSystem.addLog(result.message, 'event');
        } else {
            uiSystem.addLog(result.message, 'error');
        }
        
        return result;
    }

    // 重新开始
    restart() {
        stateMachine.initialize();
        uiSystem.showStartScreen();
        uiSystem.addLog('游戏已重新开始。', 'event');
    }

    // 导出游戏状态
    exportState() {
        return {
            gameState: stateMachine.serialize(),
            timestamp: Date.now(),
            version: '1.0'
        };
    }

    // 导入游戏状态
    importState(data) {
        try {
            if (data.gameState) {
                stateMachine.deserialize(data.gameState);
                uiSystem.updateAllUI();
                return { success: true };
            }
        } catch (e) {
            console.error('导入失败:', e);
        }
        return { success: false, error: '无效的游戏状态数据' };
    }

    // 获取游戏统计
    getStatistics() {
        if (!this.initialized) return null;

        const state = stateMachine.getState();
        const evidenceStats = evidenceSystem.getEvidenceStats();
        const endingProgress = endingSystem.getEndingProgress();
        const reasoningProgress = clueWallSystem.getReasoningProgress();

        return {
            cycles: state.time.cycleCount,
            totalTimePlayed: state.time.totalTimePassed,
            rooms: {
                total: Object.keys(GameData.rooms).length,
                visited: state.rooms.visited.length,
                unlocked: state.rooms.unlocked.length
            },
            inventory: {
                total: state.inventory.items.length,
                max: state.inventory.maxSlots
            },
            evidence: evidenceStats,
            endings: {
                total: endingProgress.totalEndings,
                unlocked: endingProgress.unlockedEndings
            },
            reasoning: reasoningProgress,
            failedAttempts: state.progress.failedAttempts,
            choicesMade: state.progress.choices.length
        };
    }

    // 显示游戏统计
    showStatistics() {
        const stats = this.getStatistics();
        if (!stats) return;

        const content = `
            <div style="line-height: 2;">
                <div style="border-bottom: 1px solid var(--border-color); padding-bottom: 10px; margin-bottom: 10px;">
                    <strong>游戏进度</strong>
                </div>
                <div>循环次数: ${stats.cycles} 次</div>
                <div>总游戏时间: ${Math.floor(stats.totalTimePlayed / 60)} 分钟</div>
                <div>房间探索: ${stats.rooms.visited}/${stats.rooms.total}</div>
                <div>失败尝试: ${stats.failedAttempts} 次</div>
                <div>做出选择: ${stats.choicesMade} 次</div>
                
                <div style="border-bottom: 1px solid var(--border-color); padding-bottom: 10px; margin: 15px 0 10px 0;">
                    <strong>证据收集</strong>
                </div>
                <div>已发现: ${stats.evidence.discovered}/${stats.evidence.total}</div>
                <div>已验证: ${stats.evidence.verified}</div>
                <div>有争议: ${stats.evidence.disputed}</div>
                <div>假证据: ${stats.evidence.fake}</div>
                
                <div style="border-bottom: 1px solid var(--border-color); padding-bottom: 10px; margin: 15px 0 10px 0;">
                    <strong>线索推理</strong>
                </div>
                <div>推理进度: ${stats.reasoning.progressPercentage}%</div>
                <div>已发现节点: ${stats.reasoning.discoveredNodes}/${stats.reasoning.totalNodes}</div>
                <div>已验证连接: ${stats.reasoning.verifiedConnections}/${stats.reasoning.totalConnections}</div>
                
                <div style="border-bottom: 1px solid var(--border-color); padding-bottom: 10px; margin: 15px 0 10px 0;">
                    <strong>结局</strong>
                </div>
                <div>已解锁: ${stats.endings.unlocked}/${stats.endings.total}</div>
            </div>
        `;

        uiSystem.showModal('游戏统计', content, [
            { text: '关闭', action: () => uiSystem.closeModal(), primary: true }
        ]);
    }
}

// 创建全局游戏实例
const game = new Game();

// 页面加载完成后初始化游戏
document.addEventListener('DOMContentLoaded', () => {
    console.log('页面加载完成，正在初始化游戏...');
    game.initialize();
    
    // 启动游戏主循环
    game.gameLoop();
    
    console.log('游戏启动成功！');
    console.log('按F12打开控制台查看详细信息');
    console.log('可用命令: game.getGameState() - 获取游戏状态');
    console.log('可用命令: game.showStatistics() - 显示游戏统计');
    console.log('可用命令: game.quickSave() - 快速保存');
    console.log('可用命令: game.quickLoad() - 快速读取');
});

// 导出到全局供控制台使用
window.game = game;