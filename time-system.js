// 时间系统 - 管理昼夜循环和时间流逝

class TimeSystem {
    constructor() {
        this.timePeriods = GameData.timeline.periods;
        this.maxTime = GameData.timeline.maxTime;
        this.resetTime = GameData.timeline.resetTime;
    }

    // 获取当前时间
    getCurrentTime() {
        const state = stateMachine.getState();
        return {
            hour: state.time.currentHour,
            minute: state.time.currentMinute,
            period: state.time.currentPeriod,
            cycle: state.time.cycleCount,
            totalPassed: state.time.totalTimePassed
        };
    }

    // 获取时间周期名称
    getTimePeriodName(periodId) {
        const period = this.timePeriods.find(p => p.id === periodId);
        return period ? period.name : '未知';
    }

    // 计算当前时间段
    calculateTimePeriod(hour) {
        for (const period of this.timePeriods) {
            if (hour >= period.startTime && hour < period.endTime) {
                return period.id;
            }
        }
        return this.timePeriods[0].id;
    }

    // 推进时间（分钟）
    advanceTime(minutes = 5) {
        const state = stateMachine.getState();
        let currentHour = state.time.currentHour;
        let currentMinute = state.time.currentMinute;

        currentMinute += minutes;

        while (currentMinute >= 60) {
            currentMinute -= 60;
            currentHour += 1;
        }

        if (currentHour >= this.maxTime) {
            currentHour = currentHour % this.maxTime;
        }

        const newPeriod = this.calculateTimePeriod(currentHour);
        const oldPeriod = state.time.currentPeriod;

        // 检查是否到达午夜重置
        if (currentHour === 0 && oldPeriod !== 'midnight') {
            this.triggerMidnightReset();
            return;
        }

        // 更新状态
        stateMachine.updateState('time.currentHour', currentHour);
        stateMachine.updateState('time.currentMinute', currentMinute);
        stateMachine.updateState('time.currentPeriod', newPeriod);
        stateMachine.updateState('time.totalTimePassed', state.time.totalTimePassed + minutes);

        // 检查时间段变化
        if (newPeriod !== oldPeriod) {
            this.onTimePeriodChange(oldPeriod, newPeriod);
        }

        // 格式化时间显示
        const timeStr = this.formatTime(currentHour, currentMinute);
        const periodName = this.getTimePeriodName(newPeriod);

        return {
            hour: currentHour,
            minute: currentMinute,
            period: newPeriod,
            periodName: periodName,
            timeString: timeStr,
            periodChanged: newPeriod !== oldPeriod
        };
    }

    // 跳转到特定时间
    jumpToTime(hour, minute = 0) {
        const state = stateMachine.getState();
        const oldPeriod = state.time.currentPeriod;

        // 计算经过的时间
        let timeDiff = 0;
        if (hour > state.time.currentHour) {
            timeDiff = (hour - state.time.currentHour) * 60 + (minute - state.time.currentMinute);
        } else if (hour === state.time.currentHour) {
            timeDiff = minute - state.time.currentMinute;
        } else {
            timeDiff = (24 - state.time.currentHour + hour) * 60 + (minute - state.time.currentMinute);
        }

        // 检查是否会跨越午夜
        if (hour === 0 || (hour < state.time.currentHour && state.time.currentHour >= 22)) {
            this.triggerMidnightReset();
            return;
        }

        const newPeriod = this.calculateTimePeriod(hour);

        stateMachine.updateState('time.currentHour', hour);
        stateMachine.updateState('time.currentMinute', minute);
        stateMachine.updateState('time.currentPeriod', newPeriod);
        stateMachine.updateState('time.totalTimePassed', state.time.totalTimePassed + Math.max(0, timeDiff));

        if (newPeriod !== oldPeriod) {
            this.onTimePeriodChange(oldPeriod, newPeriod);
        }

        return {
            hour: hour,
            minute: minute,
            period: newPeriod,
            periodName: this.getTimePeriodName(newPeriod),
            timeString: this.formatTime(hour, minute),
            periodChanged: newPeriod !== oldPeriod
        };
    }

    // 格式化时间显示
    formatTime(hour, minute) {
        const h = hour.toString().padStart(2, '0');
        const m = minute.toString().padStart(2, '0');
        return `${h}:${m}`;
    }

    // 获取当前时间字符串
    getCurrentTimeString() {
        const time = this.getCurrentTime();
        return this.formatTime(time.hour, time.minute);
    }

    // 触发午夜重置
    triggerMidnightReset() {
        const state = stateMachine.getState();
        
        // 检查是否已经触发了结局
        if (state.endings.endingTriggered) {
            return;
        }

        // 触发重置事件
        const event = GameData.events.event_midnight_reset;
        if (event) {
            // 执行重置
            const newCycle = stateMachine.resetLoop();
            
            // 显示重置消息
            const message = event.outcomes.message.replace('{cycle}', newCycle);
            
            // 触发事件
            stateMachine.triggerEvent('event_midnight_reset');
            
            // 通知UI更新
            this.onMidnightReset(newCycle, message);
        }
    }

    // 时间段变化事件
    onTimePeriodChange(oldPeriod, newPeriod) {
        const oldName = this.getTimePeriodName(oldPeriod);
        const newName = this.getTimePeriodName(newPeriod);
        
        console.log(`时间周期变化: ${oldName} -> ${newName}`);
        
        // 可以在这里添加时间段变化的特殊事件
        this.checkPeriodSpecificEvents(newPeriod);
    }

    // 检查时间段特定事件
    checkPeriodSpecificEvents(period) {
        const state = stateMachine.getState();
        
        // 傍晚 - NPC可能会出现在不同的位置
        if (period === 'early_evening') {
            // 女仆可能在打扫
            if (state.npcs.currentLocations['maid'] !== 'dining_room') {
                stateMachine.updateState('npcs.currentLocations.maid', 'dining_room');
            }
        }
        
        // 晚上 - NPC可能在聚集
        if (period === 'evening') {
            // 医生和律师可能在大厅
            if (state.npcs.currentLocations['doctor'] !== 'hall') {
                stateMachine.updateState('npcs.currentLocations.doctor', 'hall');
            }
        }
        
        // 深夜 - NPC可能分散
        if (period === 'night') {
            // 医生可能去书房，律师可能去餐厅
            if (state.npcs.currentLocations['doctor'] !== 'study') {
                stateMachine.updateState('npcs.currentLocations.doctor', 'study');
            }
            if (state.npcs.currentLocations['lawyer'] !== 'dining_room') {
                stateMachine.updateState('npcs.currentLocations.lawyer', 'dining_room');
            }
        }
        
        // 午夜 - 循环重置
        if (period === 'midnight') {
            // 已经在advanceTime中处理
        }
    }

    // 午夜重置事件（可被UI监听）
    onMidnightReset(newCycle, message) {
        console.log(`循环重置! 这是第 ${newCycle} 次循环`);
        console.log(message);
        
        // 触发自定义事件，供UI系统处理
        const event = new CustomEvent('midnightReset', {
            detail: {
                cycle: newCycle,
                message: message
            }
        });
        window.dispatchEvent(event);
    }

    // 检查是否在可用时间段
    isInAvailableTime(availableTimes) {
        if (!availableTimes || availableTimes.length === 0) {
            return true;
        }
        const state = stateMachine.getState();
        return availableTimes.includes(state.time.currentPeriod);
    }

    // 获取距离午夜的时间（分钟）
    getMinutesUntilMidnight() {
        const state = stateMachine.getState();
        const hour = state.time.currentHour;
        const minute = state.time.currentMinute;
        
        if (hour >= 0 && hour < 2) {
            // 已经过了午夜
            return 0;
        }
        
        return (24 - hour) * 60 - minute;
    }

    // 获取循环次数
    getCycleCount() {
        const state = stateMachine.getState();
        return state.time.cycleCount;
    }
}

// 创建全局时间系统实例
const timeSystem = new TimeSystem();

// 浏览器环境挂载到window
if (typeof window !== 'undefined') {
    window.timeSystem = timeSystem;
    window.TimeSystem = TimeSystem;
}