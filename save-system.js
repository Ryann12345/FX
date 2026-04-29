// 存档系统 - 管理游戏的存档和读档

class SaveSystem {
    constructor() {
        this.storageKey = 'time_loop_mystery_saves';
        this.maxSlots = 10;
    }

    // 获取所有存档
    getAllSaves() {
        try {
            const savesJson = localStorage.getItem(this.storageKey);
            if (savesJson) {
                return JSON.parse(savesJson);
            }
        } catch (e) {
            console.error('Failed to load saves:', e);
        }
        return {};
    }

    // 保存游戏
    saveGame(slotId, slotName = null) {
        try {
            // 序列化当前状态
            const stateData = stateMachine.serialize();
            
            // 创建存档信息
            const saveInfo = {
                slotId: slotId,
                slotName: slotName || `存档 ${slotId}`,
                timestamp: Date.now(),
                dateTime: new Date().toLocaleString('zh-CN'),
                gameState: stateData,
                // 添加一些摘要信息
                summary: this.generateSaveSummary()
            };

            // 获取现有存档
            const saves = this.getAllSaves();
            saves[slotId] = saveInfo;

            // 保存到localStorage
            localStorage.setItem(this.storageKey, JSON.stringify(saves));

            // 更新状态机中的存档时间
            stateMachine.updateState('save.lastSaveTime', saveInfo.timestamp);

            return {
                success: true,
                slotId: slotId,
                slotName: saveInfo.slotName,
                timestamp: saveInfo.timestamp,
                message: `游戏已保存到存档位 ${slotId}。`
            };
        } catch (e) {
            console.error('Failed to save game:', e);
            return {
                success: false,
                message: '保存失败：' + e.message
            };
        }
    }

    // 读取存档
    loadGame(slotId) {
        try {
            const saves = this.getAllSaves();
            const saveInfo = saves[slotId];

            if (!saveInfo) {
                return {
                    success: false,
                    message: `存档位 ${slotId} 没有存档。`
                };
            }

            // 反序列化状态
            const success = stateMachine.deserialize(saveInfo.gameState);

            if (!success) {
                return {
                    success: false,
                    message: '存档数据损坏，无法读取。'
                };
            }

            return {
                success: true,
                slotId: slotId,
                slotName: saveInfo.slotName,
                timestamp: saveInfo.timestamp,
                dateTime: saveInfo.dateTime,
                summary: saveInfo.summary,
                message: `已读取存档：${saveInfo.slotName}`
            };
        } catch (e) {
            console.error('Failed to load game:', e);
            return {
                success: false,
                message: '读取失败：' + e.message
            };
        }
    }

    // 删除存档
    deleteSave(slotId) {
        try {
            const saves = this.getAllSaves();
            
            if (!saves[slotId]) {
                return {
                    success: false,
                    message: `存档位 ${slotId} 没有存档。`
                };
            }

            delete saves[slotId];
            localStorage.setItem(this.storageKey, JSON.stringify(saves));

            return {
                success: true,
                slotId: slotId,
                message: `已删除存档位 ${slotId} 的存档。`
            };
        } catch (e) {
            console.error('Failed to delete save:', e);
            return {
                success: false,
                message: '删除失败：' + e.message
            };
        }
    }

    // 检查存档是否存在
    hasSave(slotId) {
        const saves = this.getAllSaves();
        return saves[slotId] !== undefined;
    }

    // 获取存档信息
    getSaveInfo(slotId) {
        const saves = this.getAllSaves();
        return saves[slotId] || null;
    }

    // 获取最近的存档
    getLatestSave() {
        const saves = this.getAllSaves();
        let latest = null;
        let latestTime = 0;

        for (const slotId in saves) {
            const save = saves[slotId];
            if (save.timestamp > latestTime) {
                latestTime = save.timestamp;
                latest = save;
            }
        }

        return latest;
    }

    // 获取可用的空存档位
    getAvailableSlot() {
        const saves = this.getAllSaves();
        
        for (let i = 1; i <= this.maxSlots; i++) {
            if (!saves[i]) {
                return i;
            }
        }

        return null;
    }

    // 生成存档摘要
    generateSaveSummary() {
        const state = stateMachine.getState();
        const currentRoom = roomSystem.getCurrentRoom();
        const time = timeSystem.getCurrentTime();
        const evidenceStats = evidenceSystem.getEvidenceStats();

        return {
            currentRoom: {
                id: state.location.currentRoomId,
                name: currentRoom?.name || '未知'
            },
            time: {
                hour: time.hour,
                minute: time.minute,
                period: time.period,
                periodName: timeSystem.getTimePeriodName(time.period)
            },
            cycle: time.cycle,
            inventory: {
                count: state.inventory.items.length
            },
            evidence: {
                discovered: evidenceStats.discovered,
                verified: evidenceStats.verified
            },
            failedAttempts: state.progress.failedAttempts
        };
    }

    // 快速保存（使用最近可用的空位）
    quickSave() {
        let slotId = this.getAvailableSlot();
        
        // 如果没有空位，使用最近的存档位
        if (!slotId) {
            const latest = this.getLatestSave();
            if (latest) {
                slotId = latest.slotId;
            } else {
                slotId = 1;
            }
        }

        const timeStr = new Date().toLocaleTimeString('zh-CN', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        const slotName = `快速存档 - ${timeStr}`;

        return this.saveGame(slotId, slotName);
    }

    // 快速读取（读取最近的存档）
    quickLoad() {
        const latest = this.getLatestSave();
        if (!latest) {
            return {
                success: false,
                message: '没有可用的存档。'
            };
        }

        return this.loadGame(latest.slotId);
    }

    // 导出存档数据
    exportSave(slotId) {
        const saves = this.getAllSaves();
        const saveInfo = saves[slotId];

        if (!saveInfo) {
            return {
                success: false,
                message: '存档不存在。'
            };
        }

        // 创建导出数据
        const exportData = {
            version: '1.0',
            exportedAt: Date.now(),
            saveInfo: saveInfo
        };

        return {
            success: true,
            data: JSON.stringify(exportData, null, 2),
            filename: `save_${slotId}_${Date.now()}.json`
        };
    }

    // 导入存档数据
    importSave(slotId, jsonData) {
        try {
            const importData = JSON.parse(jsonData);
            
            if (!importData.saveInfo || !importData.saveInfo.gameState) {
                return {
                    success: false,
                    message: '无效的存档数据。'
                };
            }

            // 验证存档数据
            const testState = JSON.parse(importData.saveInfo.gameState);
            if (!testState.time || !testState.location) {
                return {
                    success: false,
                    message: '存档数据格式错误。'
                };
            }

            // 保存到指定槽位
            const saves = this.getAllSaves();
            saves[slotId] = {
                ...importData.saveInfo,
                slotId: slotId,
                importedAt: Date.now()
            };

            localStorage.setItem(this.storageKey, JSON.stringify(saves));

            return {
                success: true,
                slotId: slotId,
                message: '存档导入成功。'
            };
        } catch (e) {
            console.error('Failed to import save:', e);
            return {
                success: false,
                message: '导入失败：' + e.message
            };
        }
    }

    // 创建快照（用于失败回溯）
    createSnapshot() {
        return stateMachine.createSnapshot();
    }

    // 恢复快照
    restoreSnapshot(snapshot) {
        if (!snapshot) {
            return {
                success: false,
                message: '无效的快照数据。'
            };
        }

        stateMachine.restoreSnapshot(snapshot);

        return {
            success: true,
            message: '已恢复到快照状态。'
        };
    }

    // 检查存储是否可用
    isStorageAvailable() {
        try {
            const test = '__storage_test__';
            localStorage.setItem(test, test);
            localStorage.removeItem(test);
            return true;
        } catch (e) {
            return false;
        }
    }

    // 清除所有存档
    clearAllSaves() {
        try {
            localStorage.removeItem(this.storageKey);
            return {
                success: true,
                message: '已清除所有存档。'
            };
        } catch (e) {
            console.error('Failed to clear saves:', e);
            return {
                success: false,
                message: '清除失败：' + e.message
            };
        }
    }
}

// 创建全局存档系统实例
const saveSystem = new SaveSystem();

// 浏览器环境挂载到window
if (typeof window !== 'undefined') {
    window.saveSystem = saveSystem;
    window.SaveSystem = SaveSystem;
}