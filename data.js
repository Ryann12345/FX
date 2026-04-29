// 游戏数据文件 - 包含所有房间、NPC、道具、证据等数据

const GameData = {
    // 时间线定义
    timeline: {
        periods: [
            { id: 'early_evening', name: '傍晚', startTime: 18, endTime: 20 },
            { id: 'evening', name: '晚上', startTime: 20, endTime: 22 },
            { id: 'night', name: '深夜', startTime: 22, endTime: 24 },
            { id: 'midnight', name: '午夜', startTime: 0, endTime: 2 }
        ],
        maxTime: 24,
        resetTime: 0,
        timeFlowSpeed: 1
    },

    // 房间定义 - 6个房间
    rooms: {
        hall: {
            id: 'hall',
            name: '大厅',
            description: '古老庄园的大厅，昏暗的灯光从水晶吊灯上垂下。墙上挂着一幅褪色的全家福，壁炉里的火焰微弱地跳动着。空气中弥漫着旧木头和某种淡淡的化学药剂味道。',
            icon: '🏛️',
            availableAtStart: true,
            unlocked: true,
            objects: [
                {
                    id: 'fireplace',
                    name: '壁炉',
                    icon: '🔥',
                    description: '壁炉里的火焰快要熄灭了，旁边堆放着一些木柴。壁炉架上有一封打开的信。',
                    interactable: true,
                    actions: ['examine', 'search'],
                    discovered: true
                },
                {
                    id: 'family_portrait',
                    name: '全家福',
                    icon: '🖼️',
                    description: '一幅褪色的油画，画中有四个人：一对中年夫妇和两个孩子。奇怪的是，其中一个孩子的脸被刮掉了。',
                    interactable: true,
                    actions: ['examine'],
                    discovered: true
                },
                {
                    id: 'main_door',
                    name: '大门',
                    icon: '🚪',
                    description: '厚重的橡木门，上面有复杂的雕刻。门锁似乎是某种特殊的机械装置。',
                    interactable: true,
                    actions: ['examine', 'try_open'],
                    discovered: true
                }
            ],
            npcsPresent: ['doctor'],
            connections: ['study', 'dining_room', 'library']
        },

        study: {
            id: 'study',
            name: '书房',
            description: '主人的书房，书架上堆满了古老的书籍。一张巨大的红木书桌摆在房间中央，桌上散落着各种文件和一个半满的酒杯。空气中有浓烈的酒精气味。',
            icon: '📚',
            availableAtStart: true,
            unlocked: true,
            objects: [
                {
                    id: 'desk',
                    name: '书桌',
                    icon: '🪑',
                    description: '红木书桌，上面有文件、一个空酒瓶和一个带血的镇纸。抽屉似乎被撬开过。',
                    interactable: true,
                    actions: ['examine', 'search'],
                    discovered: true
                },
                {
                    id: 'bookshelf',
                    name: '书架',
                    icon: '📖',
                    description: '装满古老书籍的书架，有医学、法律和文学类书籍。有一本书似乎被频繁抽出。',
                    interactable: true,
                    actions: ['examine', 'search'],
                    discovered: true
                },
                {
                    id: 'safe',
                    name: '保险箱',
                    icon: '🔐',
                    description: '嵌入墙壁的小型保险箱，需要三位数密码。',
                    interactable: true,
                    actions: ['examine', 'try_unlock'],
                    discovered: false,
                    hiddenUntil: 'clue_safe_code'
                }
            ],
            npcsPresent: ['lawyer'],
            connections: ['hall', 'master_bedroom']
        },

        dining_room: {
            id: 'dining_room',
            name: '餐厅',
            description: '豪华的餐厅，长桌上还摆着未收拾的餐具。银质餐具在昏暗的光线下闪烁着诡异的光芒。地上有一些拖拽的痕迹。',
            icon: '🍽️',
            availableAtStart: true,
            unlocked: true,
            objects: [
                {
                    id: 'dining_table',
                    name: '餐桌',
                    icon: '🍷',
                    description: '长长的餐桌，摆放着四人份的餐具。有一盘食物几乎没动过，另一盘则吃得干干净净。酒杯里有残留的红酒。',
                    interactable: true,
                    actions: ['examine', 'search'],
                    discovered: true
                },
                {
                    id: 'sideboard',
                    name: '餐具柜',
                    icon: '🗄️',
                    description: '精美的餐具柜，里面放着银质餐具和水晶杯。柜子旁边有一个空的药瓶。',
                    interactable: true,
                    actions: ['examine', 'search'],
                    discovered: true
                },
                {
                    id: 'drag_marks',
                    name: '拖拽痕迹',
                    icon: '👣',
                    description: '地毯上有明显的拖拽痕迹，从餐桌旁一直延伸到门口。痕迹很新。',
                    interactable: true,
                    actions: ['examine'],
                    discovered: true
                }
            ],
            npcsPresent: [],
            connections: ['hall', 'kitchen']
        },

        library: {
            id: 'library',
            name: '图书室',
            description: '比书房更大的图书室，四面都是书架。房间中央有一张阅读桌，桌上放着一本摊开的日记。角落里有一个古老的地球仪。',
            icon: '📕',
            availableAtStart: true,
            unlocked: true,
            objects: [
                {
                    id: 'reading_desk',
                    name: '阅读桌',
                    icon: '📓',
                    description: '阅读桌上放着一本摊开的日记，旁边有一盏台灯。日记的最后一页写着些什么。',
                    interactable: true,
                    actions: ['examine', 'read'],
                    discovered: true
                },
                {
                    id: 'ancient_books',
                    name: '古籍书架',
                    icon: '📜',
                    description: '专门放置古籍的书架，有一些关于医学和毒药的书籍。有一本书的位置是空的。',
                    interactable: true,
                    actions: ['examine', 'search'],
                    discovered: true
                },
                {
                    id: 'globe',
                    name: '地球仪',
                    icon: '🌍',
                    description: '古老的地球仪，转动起来很顺滑。底座似乎有一个隐藏的机关。',
                    interactable: true,
                    actions: ['examine', 'interact'],
                    discovered: true
                }
            ],
            npcsPresent: ['maid'],
            connections: ['hall', 'secret_room']
        },

        master_bedroom: {
            id: 'master_bedroom',
            name: '主卧室',
            description: '庄园主人的卧室，布置得相当豪华。大床凌乱不堪，床单上有明显的血迹。床头柜上放着一些药品和一张便签。',
            icon: '🛏️',
            availableAtStart: false,
            unlocked: false,
            unlockCondition: {
                type: 'item',
                itemId: 'bedroom_key'
            },
            objects: [
                {
                    id: 'bed',
                    name: '大床',
                    icon: '🩸',
                    description: '凌乱的大床，床单上有大量血迹。枕头被扔在地上，被子被掀到一边。',
                    interactable: true,
                    actions: ['examine', 'search'],
                    discovered: true
                },
                {
                    id: 'nightstand',
                    name: '床头柜',
                    icon: '💊',
                    description: '床头柜上有几种药瓶和一张便签。药瓶上的标签有些模糊。',
                    interactable: true,
                    actions: ['examine', 'search'],
                    discovered: true
                },
                {
                    id: 'wardrobe',
                    name: '衣柜',
                    icon: '👔',
                    description: '巨大的衣柜，里面挂满了昂贵的衣服。其中一件衣服上有奇怪的污渍。',
                    interactable: true,
                    actions: ['examine', 'search'],
                    discovered: true
                },
                {
                    id: 'dressing_table',
                    name: '梳妆台',
                    icon: '💄',
                    description: '女主人的梳妆台，上面有各种化妆品和首饰盒。镜子上用口红写着什么。',
                    interactable: true,
                    actions: ['examine'],
                    discovered: true
                }
            ],
            npcsPresent: [],
            connections: ['study', 'bathroom']
        },

        secret_room: {
            id: 'secret_room',
            name: '密室',
            description: '图书室后面隐藏的密室，空气浑浊而潮湿。房间里有一张手术台，上面摆放着各种医疗器械。墙上贴着一些奇怪的图表和笔记。',
            icon: '🔬',
            availableAtStart: false,
            unlocked: false,
            unlockCondition: {
                type: 'puzzle',
                puzzleId: 'globe_puzzle'
            },
            objects: [
                {
                    id: 'operating_table',
                    name: '手术台',
                    icon: '🩹',
                    description: '简易手术台，上面有干涸的血迹和各种手术刀。旁边放着一个金属托盘，里面有一些奇怪的样本。',
                    interactable: true,
                    actions: ['examine', 'search'],
                    discovered: true
                },
                {
                    id: 'medical_charts',
                    name: '病历图表',
                    icon: '📋',
                    description: '墙上贴着的病历和研究图表，似乎是关于某种罕见疾病的研究记录。日期显示研究持续了很多年。',
                    interactable: true,
                    actions: ['examine', 'read'],
                    discovered: true
                },
                {
                    id: 'locked_cabinet',
                    name: '上锁的柜子',
                    icon: '🗃️',
                    description: '一个上锁的金属柜子，需要特殊钥匙才能打开。柜子上刻着一个家族徽章。',
                    interactable: true,
                    actions: ['examine', 'try_unlock'],
                    discovered: true
                },
                {
                    id: 'research_notes',
                    name: '研究笔记',
                    icon: '📝',
                    description: '散落在桌上的研究笔记，字迹潦草但内容惊人。似乎记录了某种非法的人体实验。',
                    interactable: true,
                    actions: ['examine', 'read'],
                    discovered: true
                }
            ],
            npcsPresent: [],
            connections: ['library']
        }
    },

    // NPC定义 - 3名主要NPC
    npcs: {
        doctor: {
            id: 'doctor',
            name: '爱德华医生',
            fullName: '爱德华·霍普金斯医生',
            icon: '👨‍⚕️',
            description: '一位中年医生，是这个家族的私人医生。他看起来有些紧张，眼神躲闪。',
            initialLocation: 'hall',
            personality: '谨慎、专业，但似乎在隐瞒什么',
            motives: ['保护自己的医疗执照', '隐藏多年的秘密', '可能与家族有某种交易'],
            relationships: {
                lawyer: '表面友好，但似乎有矛盾',
                maid: '了解她的一些过去',
                family: '为这个家族服务了超过十年'
            },
            availableAtTimes: ['evening', 'night'],
            dialogue: {
                greeting: '啊，你来了。我正要去检查一下...某些事情。有什么我可以帮助你的吗？',
                topics: {
                    about_family: '这个家族...他们有很多秘密。作为医生，我知道一些不为人知的事情。',
                    about_medicine: '医学是一门复杂的科学。有时候，为了更大的利益，我们需要做出艰难的选择。',
                    about_death: '死亡...是生命的自然终结。但有时候，它会提前到来，而且方式...不自然。',
                    about_lawyer: '那位律师？他来这里是处理遗产事务的。不过我觉得他对其他事情更感兴趣。',
                    about_maid: '那个女仆？她在这里工作了很多年。她对这个庄园了如指掌，比任何人都清楚。',
                    secret: '你似乎知道得太多了。有些事情，最好让它永远成为秘密。'
                }
            },
            interrogateOptions: [
                {
                    id: 'pressure_about_medicine',
                    text: '质问他关于药物的事情',
                    requirement: null,
                    successEvidence: 'evidence_drug_bottle',
                    responses: {
                        success: '好吧...我承认。那些药是我开的，但剂量是按照医嘱的。至于为什么药瓶是空的，我也不清楚。',
                        failure: '我不知道你在说什么。作为一名医生，我严格遵守职业操守。请不要胡乱指控。'
                    },
                    timeCost: 15
                },
                {
                    id: 'ask_about_secret_room',
                    text: '询问他关于密室的事情',
                    requirement: 'evidence_secret_room_existence',
                    successEvidence: 'evidence_doctor_knowledge',
                    responses: {
                        success: '你是怎么知道那个地方的？...好吧，我承认我知道那个密室。那里曾经是...一个研究室。',
                        failure: '密室？我不知道你在说什么。这个庄园没有密室。'
                    },
                    timeCost: 20
                }
            ]
        },

        lawyer: {
            id: 'lawyer',
            name: '哈珀律师',
            fullName: '理查德·哈珀律师',
            icon: '👔',
            description: '一位精明的律师，负责处理这个家族的法律事务。他看起来很冷静，但眼神中透着算计。',
            initialLocation: 'study',
            personality: '冷静、精明、善于观察，但有点傲慢',
            motives: ['获取家族遗产信息', '寻找某个重要文件', '可能在敲诈某人'],
            relationships: {
                doctor: '互相利用的关系',
                maid: '怀疑她知道些什么',
                family: '作为家族律师多年，知道很多秘密'
            },
            availableAtTimes: ['evening', 'night'],
            dialogue: {
                greeting: '你好。我是这个家族的律师，正在处理一些紧急事务。你有什么事情吗？',
                topics: {
                    about_law: '法律是保护弱者的工具，但也是聪明人手中的武器。',
                    about_will: '遗嘱...是一件敏感的事情。我只能说，当一个人去世后，真正的人性才会暴露出来。',
                    about_family_secrets: '每个家族都有秘密。而律师的职责，就是让这些秘密永远保密。',
                    about_doctor: '那位医生？他很专业，但有时过于谨慎了。我总觉得他在隐瞒什么。',
                    about_maid: '那个女仆？她很勤劳，但眼神中藏着太多东西。',
                    secret: '你已经发现了。好吧，我承认我在寻找某份文件。那份文件关系到一大笔遗产。'
                }
            },
            interrogateOptions: [
                {
                    id: 'pressure_about_will',
                    text: '质问他关于遗嘱的事情',
                    requirement: 'evidence_will_clue',
                    successEvidence: 'evidence_will_content',
                    responses: {
                        success: '好吧，既然你已经知道了...遗嘱确实有问题。有人修改过，而且是最近修改的。',
                        failure: '遗嘱是机密文件。作为律师，我不能透露任何内容。'
                    },
                    timeCost: 15
                },
                {
                    id: 'ask_about_blackmail',
                    text: '询问他是否在敲诈某人',
                    requirement: 'evidence_blackmail_note',
                    successEvidence: 'evidence_blackmail_proof',
                    responses: {
                        success: '敲诈？这是一个严重的指控...但你是对的。我确实在利用一些信息来获取我应得的东西。',
                        failure: '敲诈？荒谬！我是一名律师，我遵守法律。'
                    },
                    timeCost: 25
                }
            ]
        },

        maid: {
            id: 'maid',
            name: '艾格尼丝',
            fullName: '艾格尼丝·贝克',
            icon: '🧹',
            description: '一位沉默寡言的中年女仆，在这个庄园工作了很多年。她看起来很害怕，总是低着头。',
            initialLocation: 'library',
            personality: '胆小、沉默，但观察力极强',
            motives: ['保护自己和家人', '隐藏过去的某个秘密', '可能目击了什么'],
            relationships: {
                doctor: '敬畏但也害怕他',
                lawyer: '不信任他',
                family: '对家族有复杂的情感'
            },
            availableAtTimes: ['early_evening', 'evening', 'night'],
            dialogue: {
                greeting: '...你好。我正在打扫，有什么事吗？请快一点，我还有很多工作要做。',
                topics: {
                    about_work: '我在这里工作了很多年。这个庄园...见证了太多事情。',
                    about_family: '这个家族...他们很复杂。表面上是光鲜亮丽的贵族，背地里却...',
                    about_what_she_saw: '我...我看到了一些事情。但我不能说。如果我说了，会发生可怕的事情。',
                    about_doctor: '那位医生...他很可怕。他看人的眼神，就像在看一件物品。',
                    about_lawyer: '那个律师？他总是在打听事情。我不喜欢他。',
                    secret: '你...你知道了？好吧，我说。那天晚上，我看到了...我看到了一切。'
                }
            },
            interrogateOptions: [
                {
                    id: 'comfort_and_ask',
                    text: '温和地安慰她，让她说出真相',
                    requirement: null,
                    successEvidence: 'evidence_maid_testimony',
                    responses: {
                        success: '你...你是个好人。好吧，我告诉你。那天晚上，我看到了...我看到了他们争吵，然后...然后有人倒下了。',
                        failure: '不...我不能说。请不要问我。'
                    },
                    timeCost: 20
                },
                {
                    id: 'pressure_about_secret',
                    text: '严厉地质问她隐瞒的秘密',
                    requirement: 'evidence_maid_secret',
                    successEvidence: 'evidence_maid_full_confession',
                    responses: {
                        success: '不要！不要把那件事说出来！...我全说，我全说。其实，那个被刮掉脸的孩子...是我。',
                        failure: '我不知道你在说什么。我只是个女仆。'
                    },
                    timeCost: 30
                }
            ]
        }
    },

    // 道具定义
    items: {
        bedroom_key: {
            id: 'bedroom_key',
            name: '主卧室钥匙',
            icon: '🔑',
            description: '一把精致的银质钥匙，上面刻着"M.B."的缩写。',
            type: 'key',
            usable: true,
            rarity: 'uncommon'
        },
        
        secret_key: {
            id: 'secret_key',
            name: '密室钥匙',
            icon: '🗝️',
            description: '一把古老的青铜钥匙，上面刻着奇怪的符号。',
            type: 'key',
            usable: true,
            rarity: 'rare'
        },
        
        envelope: {
            id: 'envelope',
            name: '未拆封的信封',
            icon: '✉️',
            description: '一个厚厚的信封，上面写着"致我的继承人"。',
            type: 'document',
            usable: false,
            rarity: 'uncommon'
        },
        
        torn_letter: {
            id: 'torn_letter',
            name: '撕碎的信件',
            icon: '📄',
            description: '被撕碎的信件碎片，需要拼凑才能阅读。',
            type: 'document',
            usable: false,
            rarity: 'common',
            dismantleInto: ['letter_fragment_1', 'letter_fragment_2', 'letter_fragment_3']
        },
        
        letter_fragment_1: {
            id: 'letter_fragment_1',
            name: '信件碎片(1)',
            icon: '📃',
            description: '信件的上半部分，可以看到"...我发现了真相，他们不能再隐瞒下去..."',
            type: 'fragment',
            usable: false,
            rarity: 'common'
        },
        
        letter_fragment_2: {
            id: 'letter_fragment_2',
            name: '信件碎片(2)',
            icon: '📃',
            description: '信件的中间部分，可以看到"...那个实验是非法的，他必须被阻止..."',
            type: 'fragment',
            usable: false,
            rarity: 'common'
        },
        
        letter_fragment_3: {
            id: 'letter_fragment_3',
            name: '信件碎片(3)',
            icon: '📃',
            description: '信件的最后部分，可以看到"...签名：伊丽莎白，日期：4月28日"',
            type: 'fragment',
            usable: false,
            rarity: 'common'
        },
        
        complete_letter: {
            id: 'complete_letter',
            name: '完整的信件',
            icon: '📜',
            description: '拼凑完整的信件，揭露了一个可怕的阴谋。',
            type: 'document',
            usable: false,
            rarity: 'rare',
            craftFrom: ['letter_fragment_1', 'letter_fragment_2', 'letter_fragment_3']
        },
        
        drug_bottle: {
            id: 'drug_bottle',
            name: '空药瓶',
            icon: '💊',
            description: '一个空的药瓶，标签已经模糊，但可以看到"镇静剂"的字样。',
            type: 'evidence',
            usable: false,
            rarity: 'common'
        },
        
        wine_glass: {
            id: 'wine_glass',
            name: '带唇印的酒杯',
            icon: '🍷',
            description: '一个红酒杯，杯口有清晰的唇印。酒中似乎有残留物。',
            type: 'evidence',
            usable: false,
            rarity: 'uncommon'
        },
        
        bloodied_handkerchief: {
            id: 'bloodied_handkerchief',
            name: '带血的手帕',
            icon: '🩸',
            description: '一条精致的手帕，上面有干了的血迹和缩写"E.H."。',
            type: 'evidence',
            usable: false,
            rarity: 'uncommon'
        },
        
        broken_watch: {
            id: 'broken_watch',
            name: '停摆的手表',
            icon: '⌚',
            description: '一只精美的手表，指针停在11:47。表壳有裂痕，似乎是被摔碎的。',
            type: 'evidence',
            usable: false,
            rarity: 'uncommon'
        },
        
        blackmail_note: {
            id: 'blackmail_note',
            name: '敲诈信',
            icon: '📝',
            description: '一封用打字机写的敲诈信，要求支付一笔巨款，否则将揭露某个秘密。',
            type: 'evidence',
            usable: false,
            rarity: 'rare'
        },
        
        medical_report: {
            id: 'medical_report',
            name: '病历报告',
            icon: '📋',
            description: '一份医学报告，关于某种罕见遗传病。患者姓名被涂黑了。',
            type: 'evidence',
            usable: false,
            rarity: 'rare'
        }
    },

    // 证据定义（包含真假、因果依赖、互斥关系）
    evidences: {
        evidence_bloodied_handkerchief: {
            id: 'evidence_bloodied_handkerchief',
            name: '带血的手帕',
            description: '在书房发现的带有血迹的手帕，缩写为"E.H."',
            icon: '🩸',
            authenticity: 'unverified',
            status: 'undiscovered',
            source: 'study',
            discoveredAt: null,
            dependencies: [],
            contradicts: [],
            supports: ['evidence_doctor_involvement'],
            notes: '缩写E.H.可能指爱德华·霍普金斯医生',
            isFake: null,
            fakeExplanation: null
        },
        
        evidence_drug_bottle: {
            id: 'evidence_drug_bottle',
            name: '空镇静剂药瓶',
            description: '在餐厅发现的空药瓶，标签显示为镇静剂',
            icon: '💊',
            authenticity: 'verified',
            status: 'undiscovered',
            source: 'dining_room',
            discoveredAt: null,
            dependencies: [],
            contradicts: ['evidence_no_drugs_used'],
            supports: ['evidence_poisoning_theory'],
            notes: '药瓶上的指纹需要比对',
            isFake: false,
            fakeExplanation: null
        },
        
        evidence_wine_glass: {
            id: 'evidence_wine_glass',
            name: '带唇印的酒杯',
            description: '餐桌上的红酒杯，有女性唇印',
            icon: '🍷',
            authenticity: 'unverified',
            status: 'undiscovered',
            source: 'dining_room',
            discoveredAt: null,
            dependencies: [],
            contradicts: [],
            supports: ['evidence_female_presence'],
            notes: '唇印可能属于女主人或女仆',
            isFake: null,
            fakeExplanation: null
        },
        
        evidence_broken_watch: {
            id: 'evidence_broken_watch',
            name: '停摆的手表',
            description: '在卧室发现的手表，停在11:47',
            icon: '⌚',
            authenticity: 'verified',
            status: 'undiscovered',
            source: 'master_bedroom',
            discoveredAt: null,
            dependencies: ['bedroom_unlocked'],
            contradicts: ['evidence_time_of_death_12am'],
            supports: ['evidence_time_of_death_1147pm'],
            notes: '这可能是死亡时间的关键证据',
            isFake: false,
            fakeExplanation: null
        },
        
        evidence_maid_testimony: {
            id: 'evidence_maid_testimony',
            name: '女仆的证词',
            description: '女仆艾格尼丝关于当晚所见的证词',
            icon: '👁️',
            authenticity: 'unverified',
            status: 'undiscovered',
            source: 'interrogation',
            discoveredAt: null,
            dependencies: [],
            contradicts: ['evidence_lawyer_testimony'],
            supports: ['evidence_argument_occurred'],
            notes: '她提到看到有人争吵',
            isFake: null,
            fakeExplanation: null
        },
        
        evidence_doctor_knowledge: {
            id: 'evidence_doctor_knowledge',
            name: '医生的供述',
            description: '爱德华医生承认知道密室的存在',
            icon: '📣',
            authenticity: 'verified',
            status: 'undiscovered',
            source: 'interrogation',
            discoveredAt: null,
            dependencies: ['evidence_secret_room_existence'],
            contradicts: [],
            supports: ['evidence_doctor_involvement'],
            notes: '医生知道那个被废弃的研究室',
            isFake: false,
            fakeExplanation: null
        },
        
        evidence_will_content: {
            id: 'evidence_will_content',
            name: '遗嘱内容',
            description: '关于家族遗嘱的关键信息',
            icon: '📜',
            authenticity: 'unverified',
            status: 'undiscovered',
            source: 'interrogation',
            discoveredAt: null,
            dependencies: ['evidence_will_clue'],
            contradicts: [],
            supports: ['evidence_motive_money'],
            notes: '遗嘱似乎被修改过',
            isFake: null,
            fakeExplanation: null
        },
        
        evidence_blackmail_proof: {
            id: 'evidence_blackmail_proof',
            name: '敲诈证据',
            description: '证明律师在进行敲诈的证据',
            icon: '💰',
            authenticity: 'verified',
            status: 'undiscovered',
            source: 'interrogation',
            discoveredAt: null,
            dependencies: ['evidence_blackmail_note'],
            contradicts: [],
            supports: ['evidence_motive_blackmail'],
            notes: '律师承认利用信息获取利益',
            isFake: false,
            fakeExplanation: null
        },
        
        evidence_secret_room_existence: {
            id: 'evidence_secret_room_existence',
            name: '密室存在证据',
            description: '证明图书室后面存在密室的证据',
            icon: '🚪',
            authenticity: 'verified',
            status: 'undiscovered',
            source: 'library',
            discoveredAt: null,
            dependencies: [],
            contradicts: [],
            supports: ['evidence_hidden_activities'],
            notes: '地球仪是开启密室的机关',
            isFake: false,
            fakeExplanation: null
        },
        
        evidence_medical_records: {
            id: 'evidence_medical_records',
            name: '医学记录',
            description: '在密室发现的医学研究记录',
            icon: '📋',
            authenticity: 'verified',
            status: 'undiscovered',
            source: 'secret_room',
            discoveredAt: null,
            dependencies: ['secret_room_unlocked'],
            contradicts: [],
            supports: ['evidence_illegal_experiments'],
            notes: '记录显示多年来一直在进行某种研究',
            isFake: false,
            fakeExplanation: null
        },
        
        evidence_maid_full_confession: {
            id: 'evidence_maid_full_confession',
            name: '女仆的完整供词',
            description: '女仆关于自己真实身份和当晚事件的完整供词',
            icon: '😭',
            authenticity: 'verified',
            status: 'undiscovered',
            source: 'interrogation',
            discoveredAt: null,
            dependencies: ['evidence_maid_secret'],
            contradicts: [],
            supports: ['evidence_true_motive'],
            notes: '她承认自己是那个被从照片上刮掉的孩子',
            isFake: false,
            fakeExplanation: null
        },
        
        evidence_complete_letter: {
            id: 'evidence_complete_letter',
            name: '完整的信件',
            description: '拼凑完整的信件，揭露了可怕的阴谋',
            icon: '📜',
            authenticity: 'verified',
            status: 'undiscovered',
            source: 'crafting',
            discoveredAt: null,
            dependencies: ['letter_fragment_1', 'letter_fragment_2', 'letter_fragment_3'],
            contradicts: [],
            supports: ['evidence_motive_revenge'],
            notes: '这封信是关键证据',
            isFake: false,
            fakeExplanation: null
        },
        
        evidence_no_drugs_used: {
            id: 'evidence_no_drugs_used',
            name: '未使用药物的证词',
            description: '医生声称没有给患者开过特殊药物',
            icon: '🗣️',
            authenticity: 'fake',
            status: 'undiscovered',
            source: 'dialogue',
            discoveredAt: null,
            dependencies: [],
            contradicts: ['evidence_drug_bottle'],
            supports: [],
            notes: '这与发现的空药瓶矛盾',
            isFake: true,
            fakeExplanation: '医生在撒谎，空药瓶证明药物确实被使用过'
        },
        
        evidence_time_of_death_12am: {
            id: 'evidence_time_of_death_12am',
            name: '午夜死亡的证词',
            description: '有人声称事件发生在午夜',
            icon: '🕛',
            authenticity: 'fake',
            status: 'undiscovered',
            source: 'dialogue',
            discoveredAt: null,
            dependencies: [],
            contradicts: ['evidence_broken_watch'],
            supports: [],
            notes: '这与手表停在11:47矛盾',
            isFake: true,
            fakeExplanation: '手表是被故意破坏来误导调查的吗？或者证词是假的？'
        }
    },

    // 事件定义
    events: {
        event_find_drug_bottle: {
            id: 'event_find_drug_bottle',
            name: '发现空药瓶',
            description: '在餐厅餐具柜旁发现了一个空药瓶',
            trigger: {
                type: 'interact',
                objectId: 'sideboard',
                action: 'search',
                roomId: 'dining_room'
            },
            conditions: [],
            outcomes: {
                addEvidence: 'evidence_drug_bottle',
                addItem: 'drug_bottle',
                timeCost: 10,
                message: '你在餐具柜旁发现了一个空药瓶。标签已经模糊，但你认出是某种镇静剂。'
            },
            oneTime: true,
            triggered: false
        },
        
        event_find_torn_letter: {
            id: 'event_find_torn_letter',
            name: '发现撕碎的信件',
            description: '在壁炉旁发现了被撕碎的信件',
            trigger: {
                type: 'interact',
                objectId: 'fireplace',
                action: 'search',
                roomId: 'hall'
            },
            conditions: [],
            outcomes: {
                addItem: 'torn_letter',
                timeCost: 5,
                message: '你在壁炉旁发现了一些被撕碎的信件碎片。也许可以将它们拼凑起来。'
            },
            oneTime: true,
            triggered: false
        },
        
        event_find_bedroom_key: {
            id: 'event_find_bedroom_key',
            name: '发现主卧室钥匙',
            description: '在书房书架中发现了主卧室钥匙',
            trigger: {
                type: 'interact',
                objectId: 'bookshelf',
                action: 'search',
                roomId: 'study'
            },
            conditions: [],
            outcomes: {
                addItem: 'bedroom_key',
                unlockRoom: 'master_bedroom',
                timeCost: 15,
                message: '你在一本书的书页间发现了一把精致的银质钥匙。上面刻着"M.B."的缩写，应该是主卧室的钥匙。'
            },
            oneTime: true,
            triggered: false
        },
        
        event_discover_globe_mechanism: {
            id: 'event_discover_globe_mechanism',
            name: '发现地球仪机关',
            description: '转动地球仪时触发了某个机关',
            trigger: {
                type: 'interact',
                objectId: 'globe',
                action: 'interact',
                roomId: 'library'
            },
            conditions: [],
            outcomes: {
                addEvidence: 'evidence_secret_room_existence',
                timeCost: 10,
                message: '你转动地球仪时，感觉底座有些异常。仔细观察后，你发现了一个隐藏的机关——这里通向一个密室！'
            },
            oneTime: true,
            triggered: false
        },
        
        event_find_broken_watch: {
            id: 'event_find_broken_watch',
            name: '发现停摆的手表',
            description: '在卧室地板上发现了一只停摆的手表',
            trigger: {
                type: 'interact',
                objectId: 'bed',
                action: 'search',
                roomId: 'master_bedroom'
            },
            conditions: [
                { type: 'room_unlocked', roomId: 'master_bedroom' }
            ],
            outcomes: {
                addEvidence: 'evidence_broken_watch',
                addItem: 'broken_watch',
                timeCost: 10,
                message: '你在床下发现了一只精美的手表。它已经停了，指针指向11:47。表壳有明显的裂痕，似乎是被摔碎的。'
            },
            oneTime: true,
            triggered: false
        },
        
        event_find_medical_records: {
            id: 'event_find_medical_records',
            name: '发现医学记录',
            description: '在密室中发现了医学研究记录',
            trigger: {
                type: 'interact',
                objectId: 'medical_charts',
                action: 'read',
                roomId: 'secret_room'
            },
            conditions: [
                { type: 'room_unlocked', roomId: 'secret_room' }
            ],
            outcomes: {
                addEvidence: 'evidence_medical_records',
                timeCost: 20,
                message: '墙上的医学图表和研究记录令人不安。它们显示多年来一直在进行某种关于遗传病的研究...而且研究对象似乎是人。'
            },
            oneTime: true,
            triggered: false
        },
        
        event_maid_sees_argument: {
            id: 'event_maid_sees_argument',
            name: '女仆目击争吵',
            description: '女仆提到她当晚看到了争吵',
            trigger: {
                type: 'dialogue',
                npcId: 'maid',
                topic: 'about_what_she_saw'
            },
            conditions: [
                { type: 'time', timePeriod: 'night' }
            ],
            outcomes: {
                addEvidence: 'evidence_maid_testimony',
                timeCost: 15,
                message: '艾格尼丝看起来很害怕，但她终于开口了："那天晚上...我在打扫时听到了争吵声。是医生和...还有律师。他们在吵着什么实验，还有钱。然后...然后我听到了什么东西摔碎的声音。"'
            },
            oneTime: true,
            triggered: false
        },
        
        event_time_advances: {
            id: 'event_time_advances',
            name: '时间流逝',
            description: '玩家的行动消耗时间',
            trigger: {
                type: 'any_action'
            },
            conditions: [],
            outcomes: {
                advanceTime: true,
                message: null
            },
            oneTime: false,
            triggered: false
        },
        
        event_midnight_reset: {
            id: 'event_midnight_reset',
            name: '午夜重置',
            description: '时间到达午夜，循环重置',
            trigger: {
                type: 'time_reached',
                hour: 0
            },
            conditions: [
                { type: 'not', condition: { type: 'ending_triggered' } }
            ],
            outcomes: {
                resetLoop: true,
                timeCost: 0,
                message: '午夜的钟声响起...你感到一阵眩晕。当你恢复意识时，你发现自己回到了循环的开始。这是第 {cycle} 次循环。'
            },
            oneTime: false,
            triggered: false
        }
    },

    // 结局定义
    endings: {
        ending_truth_uncovered: {
            id: 'ending_truth_uncovered',
            name: '真相大白',
            description: '你揭露了全部真相，打破了时间循环',
            type: 'good',
            requirements: {
                evidences: ['evidence_complete_letter', 'evidence_maid_full_confession', 'evidence_medical_records', 'evidence_doctor_knowledge'],
                npcRelationships: {
                    maid: 'trusting'
                },
                cycleCount: { min: 1, max: 5 }
            },
            narrative: `
                当你将所有证据拼凑在一起时，真相终于浮出水面。
                
                那个被从照片上刮掉的孩子，正是艾格尼丝。她是这个家族的私生女，从小被当作女仆养大，从未被承认。
                
                多年来，这个家族一直在进行非法的医学实验，试图治愈某种家族遗传病。艾格尼丝的母亲就是实验的牺牲品之一。
                
                当艾格尼丝发现真相后，她决定复仇。她利用自己对庄园的了解，策划了这一切。
                
                爱德华医生是实验的执行者，他知情但选择保持沉默。律师则利用这些秘密进行敲诈。
                
                你揭露了这一切，让真相公之于众。时间循环被打破了，因为你完成了艾格尼丝潜意识中想要的——让真相被人知道。
                
                当阳光再次升起时，你知道这一次，是新的开始。
            `,
            unlocked: false
        },
        
        ending_partial_truth: {
            id: 'ending_partial_truth',
            name: '部分真相',
            description: '你发现了部分真相，但仍有疑问',
            type: 'neutral',
            requirements: {
                evidences: ['evidence_maid_testimony', 'evidence_drug_bottle', 'evidence_broken_watch'],
                cycleCount: { min: 1, max: 10 }
            },
            narrative: `
                你收集了足够的证据，对当晚发生的事情有了一个大致的了解。
                
                有人在争吵，有人使用了药物，而事件发生在11:47左右。
                
                但是，动机是什么？真正的幕后黑手是谁？你仍有疑问。
                
                时间循环松动了，但没有完全打破。你感觉自己离真相只有一步之遥。
                
                也许下一次循环，你会找到答案。
            `,
            unlocked: false
        },
        
        ending_false_accusation: {
            id: 'ending_false_accusation',
            name: '错误指控',
            description: '你基于假证据做出了错误的判断',
            type: 'bad',
            requirements: {
                evidences: ['evidence_no_drugs_used', 'evidence_time_of_death_12am'],
                ignoredEvidences: ['evidence_drug_bottle', 'evidence_broken_watch'],
                cycleCount: { min: 1 }
            },
            narrative: `
                你相信了那些假证词，对无辜的人提出了指控。
                
                但在内心深处，你知道有些事情不对劲。那些证据之间的矛盾无法解释。
                
                时间循环没有打破。事实上，你感觉它变得更加牢固了。
                
                也许下一次，你会更加仔细地辨别证据的真伪。
            `,
            unlocked: false
        },
        
        ending_never_ending: {
            id: 'ending_never_ending',
            name: '永恒循环',
            description: '你在循环中迷失了方向',
            type: 'bad',
            requirements: {
                cycleCount: { min: 10 }
            },
            narrative: `
                第10次循环了。你感觉自己被困在这个永恒的夜晚，永远无法逃脱。
                
                证据变得模糊，记忆开始混淆。你不确定什么是真实的，什么是循环带来的幻觉。
                
                也许...也许接受这个循环才是唯一的出路。
                
                午夜的钟声再次响起。你知道接下来会发生什么。
                
                但这一次，你不再抗拒。
            `,
            unlocked: false
        },
        
        ending_secret_alliance: {
            id: 'ending_secret_alliance',
            name: '秘密联盟',
            description: '你与其中一人达成了秘密协议',
            type: 'neutral',
            requirements: {
                npcRelationships: {
                    doctor: 'trusting',
                    lawyer: 'distrusting'
                },
                evidences: ['evidence_blackmail_proof'],
                choices: ['alliance_with_doctor']
            },
            narrative: `
                爱德华医生看着你，眼中闪过复杂的情绪。
                
                "你知道了很多。"他说，"律师在敲诈我。他知道那个实验的事情。"
                
                他停顿了一下，然后继续："我们可以做个交易。我告诉你我知道的一切，你帮我摆脱律师的控制。"
                
                你考虑了一下，然后点了点头。
                
                时间循环没有打破，但你有了一个盟友。
            
                也许这是走向真相的第一步。
            `,
            unlocked: false
        }
    },

    // 合成配方
    craftingRecipes: {
        recipe_complete_letter: {
            id: 'recipe_complete_letter',
            name: '拼凑信件',
            ingredients: ['letter_fragment_1', 'letter_fragment_2', 'letter_fragment_3'],
            result: 'complete_letter',
            resultType: 'item',
            description: '将三个信件碎片拼凑成完整的信件'
        }
    },

    // 拆解配方
    dismantlingRecipes: {
        recipe_torn_letter: {
            id: 'recipe_torn_letter',
            name: '拆开撕碎的信件',
            item: 'torn_letter',
            results: ['letter_fragment_1', 'letter_fragment_2', 'letter_fragment_3'],
            description: '将撕碎的信件拆成三个碎片'
        }
    },

    // 线索墙节点和连接
    clueWall: {
        nodes: {
            victim: {
                id: 'victim',
                name: '受害者',
                icon: '⚰️',
                position: { x: 150, y: 100 },
                connectedTo: ['time_of_death', 'cause_of_death']
            },
            time_of_death: {
                id: 'time_of_death',
                name: '死亡时间',
                icon: '🕐',
                position: { x: 100, y: 200 },
                connectedTo: ['broken_watch', 'testimonies']
            },
            cause_of_death: {
                id: 'cause_of_death',
                name: '死因',
                icon: '💀',
                position: { x: 200, y: 200 },
                connectedTo: ['drug_bottle', 'injury']
            },
            broken_watch: {
                id: 'broken_watch',
                name: '停摆的手表',
                icon: '⌚',
                position: { x: 50, y: 300 },
                connectedTo: ['time_of_death'],
                evidenceRequired: 'evidence_broken_watch'
            },
            testimonies: {
                id: 'testimonies',
                name: '证词',
                icon: '👁️',
                position: { x: 150, y: 300 },
                connectedTo: ['time_of_death', 'maid', 'doctor', 'lawyer'],
                evidenceRequired: 'evidence_maid_testimony'
            },
            drug_bottle: {
                id: 'drug_bottle',
                name: '空药瓶',
                icon: '💊',
                position: { x: 250, y: 300 },
                connectedTo: ['cause_of_death', 'doctor'],
                evidenceRequired: 'evidence_drug_bottle'
            },
            injury: {
                id: 'injury',
                name: '外伤',
                icon: '🩸',
                position: { x: 350, y: 300 },
                connectedTo: ['cause_of_death', 'handkerchief']
            },
            maid: {
                id: 'maid',
                name: '艾格尼丝',
                icon: '🧹',
                position: { x: 100, y: 400 },
                connectedTo: ['testimonies', 'secret_past'],
                evidenceRequired: 'evidence_maid_testimony'
            },
            doctor: {
                id: 'doctor',
                name: '爱德华医生',
                icon: '👨‍⚕️',
                position: { x: 200, y: 400 },
                connectedTo: ['testimonies', 'drug_bottle', 'secret_room'],
                evidenceRequired: 'evidence_doctor_knowledge'
            },
            lawyer: {
                id: 'lawyer',
                name: '哈珀律师',
                icon: '👔',
                position: { x: 300, y: 400 },
                connectedTo: ['testimonies', 'blackmail']
            },
            handkerchief: {
                id: 'handkerchief',
                name: '带血的手帕',
                icon: '🩸',
                position: { x: 400, y: 400 },
                connectedTo: ['injury'],
                evidenceRequired: 'evidence_bloodied_handkerchief'
            },
            secret_past: {
                id: 'secret_past',
                name: '秘密过去',
                icon: '🔮',
                position: { x: 100, y: 500 },
                connectedTo: ['maid', 'motive_revenge'],
                evidenceRequired: 'evidence_maid_full_confession'
            },
            secret_room: {
                id: 'secret_room',
                name: '密室',
                icon: '🚪',
                position: { x: 200, y: 500 },
                connectedTo: ['doctor', 'medical_records'],
                evidenceRequired: 'evidence_secret_room_existence'
            },
            blackmail: {
                id: 'blackmail',
                name: '敲诈',
                icon: '💰',
                position: { x: 300, y: 500 },
                connectedTo: ['lawyer', 'motive_money'],
                evidenceRequired: 'evidence_blackmail_proof'
            },
            medical_records: {
                id: 'medical_records',
                name: '医学记录',
                icon: '📋',
                position: { x: 200, y: 600 },
                connectedTo: ['secret_room', 'motive_experiment'],
                evidenceRequired: 'evidence_medical_records'
            },
            motive_revenge: {
                id: 'motive_revenge',
                name: '复仇动机',
                icon: '⚔️',
                position: { x: 100, y: 600 },
                connectedTo: ['secret_past', 'complete_letter']
            },
            motive_money: {
                id: 'motive_money',
                name: '金钱动机',
                icon: '💎',
                position: { x: 300, y: 600 },
                connectedTo: ['blackmail', 'will']
            },
            motive_experiment: {
                id: 'motive_experiment',
                name: '实验动机',
                icon: '🧪',
                position: { x: 200, y: 700 },
                connectedTo: ['medical_records']
            },
            complete_letter: {
                id: 'complete_letter',
                name: '完整信件',
                icon: '📜',
                position: { x: 100, y: 700 },
                connectedTo: ['motive_revenge'],
                evidenceRequired: 'evidence_complete_letter'
            },
            will: {
                id: 'will',
                name: '遗嘱',
                icon: '📝',
                position: { x: 300, y: 700 },
                connectedTo: ['motive_money'],
                evidenceRequired: 'evidence_will_content'
            }
        },
        connections: [
            { from: 'victim', to: 'time_of_death', verified: null },
            { from: 'victim', to: 'cause_of_death', verified: null },
            { from: 'time_of_death', to: 'broken_watch', verified: true },
            { from: 'time_of_death', to: 'testimonies', verified: true },
            { from: 'cause_of_death', to: 'drug_bottle', verified: true },
            { from: 'cause_of_death', to: 'injury', verified: null },
            { from: 'testimonies', to: 'maid', verified: true },
            { from: 'testimonies', to: 'doctor', verified: true },
            { from: 'testimonies', to: 'lawyer', verified: true },
            { from: 'drug_bottle', to: 'doctor', verified: true },
            { from: 'injury', to: 'handkerchief', verified: null },
            { from: 'maid', to: 'secret_past', verified: true },
            { from: 'doctor', to: 'secret_room', verified: true },
            { from: 'lawyer', to: 'blackmail', verified: null },
            { from: 'secret_past', to: 'motive_revenge', verified: true },
            { from: 'secret_room', to: 'medical_records', verified: true },
            { from: 'blackmail', to: 'motive_money', verified: null },
            { from: 'medical_records', to: 'motive_experiment', verified: true },
            { from: 'motive_revenge', to: 'complete_letter', verified: null },
            { from: 'motive_money', to: 'will', verified: null }
        ]
    }
};

// 浏览器环境挂载到window
if (typeof window !== 'undefined') {
    window.GameData = GameData;
}

// Node.js环境导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GameData;
}