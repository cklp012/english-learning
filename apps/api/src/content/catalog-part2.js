export const scenarioCatalogPart2 = [
  {
    slug: "dining-out",
    title: "和同学出去吃饭",
    subtitle: "Eating Out",
    description: "点餐、AA、表达口味和餐桌沟通。",
    roleplay: {
      npcRole: "classmate at a restaurant",
      starter:
        "Do you want to split a couple of dishes, or would you rather order your own?",
      objective: "自然讨论分账、忌口和点餐偏好。"
    },
    cards: [
      {
        slug: "dining-split-the-bill",
        type: "vocabulary",
        title: "split the bill",
        translation: "AA / 分账",
        usageContext: "和朋友吃饭结账时使用。",
        example: "Do you want to split the bill evenly, or pay for what we ordered?",
        exampleTranslation: "你想平摊，还是各付各点的？"
      },
      {
        slug: "dining-im-good-with-whatever",
        type: "expression",
        title: "I'm good with whatever.",
        translation: "我都可以。",
        usageContext: "别人征求你对餐厅或菜品意见时。",
        example: "Thai or Mexican both sound good. I'm good with whatever.",
        exampleTranslation: "泰餐和墨西哥菜都不错，我都可以。",
        cultureNote: "比 I have no opinion 更自然，语气也更随和。",
        textbookVersion: "I have no special preference.",
        naturalVersion: "I'm good with whatever."
      }
    ],
    judgmentItems: [
      {
        prompt: "同学问你想吃什么，你其实都行，哪句更像真实口语？",
        choices: [
          "I have no special preference.",
          "I'm good with whatever."
        ],
        correctIndex: 1,
        explanation: "I'm good with whatever 非常常见，既轻松又不会显得太正式。"
      }
    ]
  },
  {
    slug: "professor-chat",
    title: "课后和教授闲聊",
    subtitle: "Chatting With Professors",
    description: "在轻松但仍然尊重的语境下自然交流。",
    roleplay: {
      npcRole: "professor",
      starter:
        "Thanks for staying after class. What did you think about today's discussion?",
      objective: "表达兴趣、提简短问题，并留下继续交流的空间。"
    },
    cards: [
      {
        slug: "professor-takeaway",
        type: "vocabulary",
        title: "takeaway",
        translation: "收获 / 主要感想",
        usageContext: "和教授总结自己从课程里得到什么时。",
        example: "My biggest takeaway from today's lecture was how policy shapes behavior.",
        exampleTranslation: "我今天这节课最大的收获是政策会怎样影响人的行为。"
      },
      {
        slug: "professor-that-really-stuck-with-me",
        type: "expression",
        title: "That really stuck with me.",
        translation: "那一点让我印象很深。",
        usageContext: "课后回应教授、表达你认真听了内容。",
        example: "What you said about public trust really stuck with me.",
        exampleTranslation: "你刚才讲到公众信任那部分让我印象特别深。",
        cultureNote:
          "比 That impressed me 更具体，显得你真正在思考内容而不是客套。",
        textbookVersion: "That impressed me very much.",
        naturalVersion: "That really stuck with me."
      }
    ],
    judgmentItems: [
      {
        prompt: "教授课后问你有没有感触深的点，哪句回应更自然？",
        choices: [
          "That impressed me very much.",
          "That really stuck with me."
        ],
        correctIndex: 1,
        explanation: "stuck with me 更贴合课后反思的真实语境。"
      }
    ]
  },
  {
    slug: "grocery",
    title: "超市/日常购物",
    subtitle: "Grocery Shopping",
    description: "找货、比价、问店员、处理结账小问题。",
    roleplay: {
      npcRole: "store employee",
      starter:
        "Hi there, can I help you find anything or check a price for you?",
      objective: "自然问商品位置、替代品和折扣。"
    },
    cards: [
      {
        slug: "grocery-aisle",
        type: "vocabulary",
        title: "aisle",
        translation: "货架通道",
        usageContext: "问店员东西在哪一排时使用。",
        example: "Excuse me, what aisle is the pasta sauce in?",
        exampleTranslation: "不好意思，意面酱在哪一排？"
      },
      {
        slug: "grocery-im-just-looking",
        type: "expression",
        title: "I'm just looking.",
        translation: "我先随便看看。",
        usageContext: "店员来问需不需要帮忙时。",
        example: "Thanks, I'm just looking right now.",
        exampleTranslation: "谢谢，我现在先随便看看。",
        cultureNote: "在美国商店里这是非常标准、礼貌的回复。",
        textbookVersion: "I only want to see around.",
        naturalVersion: "I'm just looking."
      }
    ],
    judgmentItems: [
      {
        prompt: "店员走过来问要不要帮忙，你只是想先自己看看，哪句最好？",
        choices: [
          "I only want to see around.",
          "I'm just looking."
        ],
        correctIndex: 1,
        explanation: "I'm just looking 是商店里最常见的礼貌回复。"
      }
    ]
  },
  {
    slug: "customer-service",
    title: "打客服电话",
    subtitle: "Customer Service Calls",
    description: "表达问题、推进处理、礼貌追问和确认工单。",
    roleplay: {
      npcRole: "customer service rep",
      starter:
        "Thanks for calling support. Could you tell me a little more about the issue?",
      objective: "清楚描述问题，推进客服给出解决方案。"
    },
    cards: [
      {
        slug: "service-case-number",
        type: "vocabulary",
        title: "case number",
        translation: "工单号 / 案件编号",
        usageContext: "和客服跟进某个问题时。",
        example: "Could you give me the case number so I can follow up later?",
        exampleTranslation: "你可以把工单号给我吗？这样我之后可以跟进。"
      },
      {
        slug: "service-ive-been-transferred-twice",
        type: "expression",
        title: "I've been transferred twice already.",
        translation: "我已经被转接两次了。",
        usageContext: "礼貌表达 frustration，同时提示对方别再踢皮球。",
        example:
          "I understand, but I've been transferred twice already, so I'm hoping we can resolve it here.",
        exampleTranslation: "我理解，但我已经被转接两次了，所以希望这次能直接解决。",
        cultureNote:
          "表达不满时通常先 keep calm，再说明 inconvenience，会比直接抱怨更有效。",
        textbookVersion: "You have transferred me many times.",
        naturalVersion: "I've been transferred twice already."
      }
    ],
    judgmentItems: [
      {
        prompt: "你想礼貌地提醒客服你已经被转接很多次，哪句更自然？",
        choices: [
          "You have transferred me many times.",
          "I've been transferred twice already."
        ],
        correctIndex: 1,
        explanation: "被动表达更自然，也更符合客服电话中的说法。"
      }
    ]
  },
  {
    slug: "internet-slang",
    title: "网络用语/校园梗",
    subtitle: "Internet Slang",
    description: "理解同学聊天、社媒评论和校园 meme 里的常用表达。",
    roleplay: {
      npcRole: "friend texting you",
      starter: "That exam was brutal. I need to lie down for like three business days.",
      objective: "理解夸张幽默表达，并自然接梗。"
    },
    cards: [
      {
        slug: "slang-low-key",
        type: "vocabulary",
        title: "low-key",
        translation: "有点 / 暗暗地 / 低调地",
        usageContext: "表达不那么强烈但真实的感受。",
        example: "I'm low-key excited for the game tonight.",
        exampleTranslation: "我其实有点期待今晚那场比赛。"
      },
      {
        slug: "slang-im-dead",
        type: "expression",
        title: "I'm dead.",
        translation: "笑死我了 / 我人没了。",
        usageContext: "朋友说了很离谱或很好笑的话时。",
        example: "You called the group project a trust fall? I'm dead.",
        exampleTranslation: "你把小组作业说成信任倒下游戏？笑死我了。",
        cultureNote:
          "这是夸张幽默，不是真的不舒服。要看对象和语境，正式场合别用。",
        textbookVersion: "That is very funny.",
        naturalVersion: "I'm dead."
      }
    ],
    judgmentItems: [
      {
        prompt: "朋友在群里说了个很离谱的梗，你想回复“笑死”，哪句更贴近网感？",
        choices: [
          "That is very funny.",
          "I'm dead."
        ],
        correctIndex: 1,
        explanation: "I'm dead 是很常见的夸张网络表达，但要避免在正式场合使用。"
      }
    ]
  }
];
