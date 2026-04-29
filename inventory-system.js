// 背包系统 - 管理物品、合成和拆解

class InventorySystem {
    constructor() {
        this.items = GameData.items;
        this.craftingRecipes = GameData.craftingRecipes;
        this.dismantlingRecipes = GameData.dismantlingRecipes;
    }

    // 获取所有物品数据
    getAllItems() {
        return this.items;
    }

    // 获取物品数据
    getItem(itemId) {
        return this.items[itemId] || null;
    }

    // 获取背包物品
    getInventoryItems() {
        const state = stateMachine.getState();
        const itemIds = state.inventory.items;
        
        return itemIds.map(itemId => ({
            id: itemId,
            ...this.getItem(itemId)
        }));
    }

    // 检查是否有物品
    hasItem(itemId) {
        return stateMachine.hasItem(itemId);
    }

    // 添加物品到背包
    addItem(itemId) {
        const item = this.getItem(itemId);
        if (!item) {
            return {
                success: false,
                message: '物品不存在。'
            };
        }

        if (stateMachine.addItem(itemId)) {
            return {
                success: true,
                item: item,
                message: `你获得了：${item.name}`
            };
        }

        return {
            success: false,
            message: '背包已满。'
        };
    }

    // 从背包移除物品
    removeItem(itemId) {
        if (stateMachine.removeItem(itemId)) {
            const item = this.getItem(itemId);
            return {
                success: true,
                item: item,
                message: `你失去了：${item ? item.name : itemId}`
            };
        }

        return {
            success: false,
            message: '你没有这个物品。'
        };
    }

    // 使用物品
    useItem(itemId, target = null) {
        const item = this.getItem(itemId);
        if (!item) {
            return {
                success: false,
                message: '物品不存在。'
            };
        }

        if (!this.hasItem(itemId)) {
            return {
                success: false,
                message: '你没有这个物品。'
            };
        }

        if (!item.usable) {
            return {
                success: false,
                message: '这个物品无法使用。'
            };
        }

        // 钥匙类型物品
        if (item.type === 'key') {
            if (target) {
                // 尝试解锁房间
                return roomSystem.tryUnlockRoom(target, itemId);
            }
            return {
                success: false,
                message: '你需要选择一个目标来使用这把钥匙。'
            };
        }

        // 文档类型物品
        if (item.type === 'document') {
            return {
                success: true,
                item: item,
                message: item.description
            };
        }

        // 证据类型物品
        if (item.type === 'evidence') {
            // 切换到证据面板
            return {
                success: true,
                item: item,
                openPanel: 'evidence',
                message: `这是一个证据物品：${item.name}\n${item.description}`
            };
        }

        return {
            success: true,
            item: item,
            message: `你使用了${item.name}。`
        };
    }

    // 获取选中的物品
    getSelectedItem() {
        const state = stateMachine.getState();
        const itemId = state.inventory.selectedItem;
        if (itemId) {
            return this.getItem(itemId);
        }
        return null;
    }

    // 选中物品
    selectItem(itemId) {
        if (this.hasItem(itemId)) {
            stateMachine.updateState('inventory.selectedItem', itemId);
            return {
                success: true,
                item: this.getItem(itemId),
                message: `你选中了：${this.getItem(itemId)?.name}`
            };
        }
        return {
            success: false,
            message: '你没有这个物品。'
        };
    }

    // 取消选中
    deselectItem() {
        stateMachine.updateState('inventory.selectedItem', null);
        return {
            success: true,
            message: '你取消了物品选择。'
        };
    }

    // 获取合成配方
    getCraftingRecipes() {
        return this.craftingRecipes;
    }

    // 检查是否可以合成
    canCraft() {
        const state = stateMachine.getState();
        const craftSlots = state.crafting.craftSlots.filter(s => s !== null);

        if (craftSlots.length < 2) {
            return {
                canCraft: false,
                message: '需要放入至少两个物品才能合成。'
            };
        }

        // 检查所有配方
        for (const recipeId in this.craftingRecipes) {
            const recipe = this.craftingRecipes[recipeId];
            const ingredients = recipe.ingredients;

            // 检查是否包含所有必要材料
            const hasAllIngredients = ingredients.every(ing => 
                craftSlots.includes(ing) || this.hasItem(ing)
            );

            if (hasAllIngredients) {
                return {
                    canCraft: true,
                    recipe: recipe,
                    message: `可以合成：${this.getItem(recipe.result)?.name || recipe.result}`
                };
            }
        }

        return {
            canCraft: false,
            message: '这些物品无法合成任何东西。'
        };
    }

    // 放入合成槽位
    putInCraftSlot(slotIndex, itemId) {
        if (!this.hasItem(itemId)) {
            return {
                success: false,
                message: '你没有这个物品。'
            };
        }

        stateMachine.setCraftSlot(slotIndex, itemId);
        return {
            success: true,
            slotIndex: slotIndex,
            item: this.getItem(itemId),
            message: `你将${this.getItem(itemId)?.name}放入合成槽${slotIndex + 1}。`
        };
    }

    // 从合成槽位取出
    takeFromCraftSlot(slotIndex) {
        const state = stateMachine.getState();
        const itemId = state.crafting.craftSlots[slotIndex];

        if (itemId) {
            stateMachine.setCraftSlot(slotIndex, null);
            return {
                success: true,
                item: this.getItem(itemId),
                message: `你从合成槽${slotIndex + 1}取出了${this.getItem(itemId)?.name}。`
            };
        }

        return {
            success: false,
            message: '这个槽位是空的。'
        };
    }

    // 执行合成
    performCraft() {
        const canCraftResult = this.canCraft();
        
        if (!canCraftResult.canCraft) {
            return canCraftResult;
        }

        const recipe = canCraftResult.recipe;
        const state = stateMachine.getState();
        const craftSlots = state.crafting.craftSlots;

        // 消耗材料
        for (const ingredient of recipe.ingredients) {
            // 检查是在合成槽还是在背包
            const slotIndex = craftSlots.indexOf(ingredient);
            if (slotIndex !== -1) {
                // 从合成槽消耗
                stateMachine.setCraftSlot(slotIndex, null);
            }
            // 从背包消耗
            this.removeItem(ingredient);
        }

        // 添加产物
        const resultItem = this.getItem(recipe.result);
        this.addItem(recipe.result);

        // 发现配方
        if (!state.crafting.discoveredRecipes.includes(recipe.id)) {
            stateMachine.updateState('crafting.discoveredRecipes', [...state.crafting.discoveredRecipes, recipe.id]);
        }

        // 推进时间
        timeSystem.advanceTime(5);

        return {
            success: true,
            recipe: recipe,
            result: resultItem,
            message: `合成成功！你获得了：${resultItem?.name}`
        };
    }

    // 清空合成槽
    clearCraftSlots() {
        stateMachine.clearCraftSlots();
        return {
            success: true,
            message: '你清空了合成槽。'
        };
    }

    // 获取拆解配方
    getDismantlingRecipes() {
        return this.dismantlingRecipes;
    }

    // 检查是否可以拆解
    canDismantle(itemId) {
        if (!this.hasItem(itemId)) {
            return {
                canDismantle: false,
                message: '你没有这个物品。'
            };
        }

        // 检查是否有拆解配方
        for (const recipeId in this.dismantlingRecipes) {
            const recipe = this.dismantlingRecipes[recipeId];
            if (recipe.item === itemId) {
                return {
                    canDismantle: true,
                    recipe: recipe,
                    message: `可以拆解为：${recipe.results.map(r => this.getItem(r)?.name || r).join('、')}`
                };
            }
        }

        // 检查物品是否有内置拆解配方
        const item = this.getItem(itemId);
        if (item && item.dismantleInto) {
            return {
                canDismantle: true,
                results: item.dismantleInto,
                message: `可以拆解为：${item.dismantleInto.map(r => this.getItem(r)?.name || r).join('、')}`
            };
        }

        return {
            canDismantle: false,
            message: '这个物品无法拆解。'
        };
    }

    // 执行拆解
    performDismantle(itemId) {
        const canDismantleResult = this.canDismantle(itemId);
        
        if (!canDismantleResult.canDismantle) {
            return canDismantleResult;
        }

        // 获取拆解结果
        let results;
        if (canDismantleResult.recipe) {
            results = canDismantleResult.recipe.results;
        } else {
            results = canDismantleResult.results;
        }

        // 移除原物品
        this.removeItem(itemId);

        // 添加拆解产物
        const addedItems = [];
        for (const resultId of results) {
            const addResult = this.addItem(resultId);
            if (addResult.success) {
                addedItems.push(this.getItem(resultId));
            }
        }

        // 推进时间
        timeSystem.advanceTime(3);

        return {
            success: true,
            originalItem: this.getItem(itemId),
            resultItems: addedItems,
            message: `拆解成功！你获得了：${addedItems.map(item => item.name).join('、')}`
        };
    }

    // 获取背包容量信息
    getInventoryInfo() {
        const state = stateMachine.getState();
        return {
            current: state.inventory.items.length,
            max: state.inventory.maxSlots,
            available: state.inventory.maxSlots - state.inventory.items.length
        };
    }

    // 按类型获取物品
    getItemsByType(type) {
        return this.getInventoryItems().filter(item => item.type === type);
    }

    // 获取钥匙
    getKeys() {
        return this.getItemsByType('key');
    }

    // 获取文档
    getDocuments() {
        return this.getItemsByType('document');
    }

    // 获取证据物品
    getEvidenceItems() {
        return this.getItemsByType('evidence');
    }

    // 检查物品是否为碎片
    isFragment(itemId) {
        const item = this.getItem(itemId);
        return item && item.type === 'fragment';
    }

    // 检查物品是否可合成
    isCraftable(itemId) {
        // 检查是否有配方需要这个物品
        for (const recipeId in this.craftingRecipes) {
            const recipe = this.craftingRecipes[recipeId];
            if (recipe.ingredients.includes(itemId)) {
                return true;
            }
        }
        return false;
    }

    // 检查物品是否可拆解
    isDismantlable(itemId) {
        return this.canDismantle(itemId).canDismantle;
    }
}

// 创建全局背包系统实例
const inventorySystem = new InventorySystem();

// 浏览器环境挂载到window
if (typeof window !== 'undefined') {
    window.inventorySystem = inventorySystem;
    window.InventorySystem = InventorySystem;
}