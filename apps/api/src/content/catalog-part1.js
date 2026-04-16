export const scenarioCatalogPart1 = [
  {
    slug: "housing",
    title: "租房",
    subtitle: "Apartment Hunting",
    description: "看房、签约、报修时最常用的生活英语。",
    roleplay: {
      npcRole: "leasing agent",
      starter:
        "Hi! Are you here for the apartment tour? Let me know what matters most to you.",
      objective: "问清 lease、utilities、move-in 时间，并自然表达自己的关注点。"
    },
    cards: [
      {
        slug: "housing-lease-term",
        type: "vocabulary",
        title: "lease term",
        translation: "租约期限",
        usageContext: "和中介确认合同长度时使用。",
        example: "Could you remind me what the lease term is for this unit?",
        exampleTranslation: "你可以再提醒我一下这套房的租约期限是多久吗？"
      },
      {
        slug: "housing-utilities-included",
        type: "expression",
        title: "Are utilities included?",
        translation: "水电网这些包在房租里吗？",
        usageContext: "看房时询问每月真实支出。",
        example: "The place looks great. Are utilities included, or paid separately?",
        exampleTranslation: "这地方看起来不错。水电网这些是包在房租里，还是要另外付？",
        cultureNote:
          "在美国租房时，utilities 通常指 electricity, water, gas, internet 等基础开销。",
        textbookVersion: "Does this apartment include water and electricity fees?",
        naturalVersion: "Are utilities included?"
      }
    ],
    judgmentItems: [
      {
        prompt: "你在看房，想快速确认房租是否含水电网，哪句更自然？",
        choices: [
          "Are utilities included?",
          "Does this apartment include water and electricity fees?"
        ],
        correctIndex: 0,
        explanation: "美国租房语境里直接说 utilities included 最自然，也更高频。"
      }
    ]
  },
  {
    slug: "doctor-visit",
    title: "看病就医",
    subtitle: "Doctor Visit",
    description: "预约、描述症状、了解保险与后续安排。",
    roleplay: {
      npcRole: "front desk staff",
      starter:
        "Good morning. Are you checking in for an appointment or trying to schedule one?",
      objective: "描述症状、预约方式和 insurance 问题。"
    },
    cards: [
      {
        slug: "doctor-symptoms",
        type: "vocabulary",
        title: "symptoms",
        translation: "症状",
        usageContext: "向医生或前台描述自己哪里不舒服。",
        example: "I've had flu-like symptoms since yesterday morning.",
        exampleTranslation: "从昨天早上开始，我就一直有点像流感的症状。"
      },
      {
        slug: "doctor-walk-in",
        type: "expression",
        title: "Do you take walk-ins?",
        translation: "你们接受不预约直接来看吗？",
        usageContext: "不确定是否需要预约时询问前台。",
        example: "I wasn't able to book online. Do you take walk-ins?",
        exampleTranslation: "我没能在线预约上。你们接受直接来看的病人吗？",
        cultureNote:
          "walk-in 在美国医疗、理发、维修等场景都很常见，表示没预约直接到店。",
        textbookVersion: "Can I come without an appointment?",
        naturalVersion: "Do you take walk-ins?"
      }
    ],
    judgmentItems: [
      {
        prompt: "你临时想去学校附近诊所看病，哪句更像当地人会说的？",
        choices: [
          "Can I come without an appointment?",
          "Do you take walk-ins?"
        ],
        correctIndex: 1,
        explanation: "walk-ins 是诊所前台很熟悉的固定表达。"
      }
    ]
  },
  {
    slug: "campus-life",
    title: "大学校园生活",
    subtitle: "Campus Life",
    description: "选课、社团、作业、校园事务中的自然表达。",
    roleplay: {
      npcRole: "classmate",
      starter:
        "Hey, are you going to the club fair later? I heard a lot of student orgs are recruiting.",
      objective: "自然聊选课、社团和时间安排。"
    },
    cards: [
      {
        slug: "campus-office-hours",
        type: "vocabulary",
        title: "office hours",
        translation: "教授答疑时间",
        usageContext: "和教授或同学聊课业支持时。",
        example: "I'm going to stop by her office hours before the midterm.",
        exampleTranslation: "我准备在期中考试前去她的答疑时间问几个问题。"
      },
      {
        slug: "campus-im-swamped",
        type: "expression",
        title: "I'm swamped this week.",
        translation: "我这周忙爆了。",
        usageContext: "和同学解释最近事情很多。",
        example: "I'd love to hang out, but I'm swamped this week with labs.",
        exampleTranslation: "我很想出去，但我这周实验太多了，真的忙不过来。",
        cultureNote:
          "swamped 很口语，表达被任务淹没的感觉，比 very busy 更像真实校园对话。",
        textbookVersion: "I am very busy this week.",
        naturalVersion: "I'm swamped this week."
      }
    ],
    judgmentItems: [
      {
        prompt: "同学约你出去，但你这周项目和考试很多，哪句更地道？",
        choices: [
          "I am very busy this week.",
          "I'm swamped this week."
        ],
        correctIndex: 1,
        explanation: "swamped 更像美国大学生日常口语，也更有画面感。"
      }
    ]
  },
  {
    slug: "roommates",
    title: "和室友相处",
    subtitle: "Living With Roommates",
    description: "边界沟通、分工协作和礼貌表达。",
    roleplay: {
      npcRole: "roommate",
      starter:
        "Hey, a few friends might come by tonight. Just wanted to check if that's okay with you.",
      objective: "礼貌表达边界、噪音、清洁和共享空间安排。"
    },
    cards: [
      {
        slug: "roommates-shared-space",
        type: "vocabulary",
        title: "shared space",
        translation: "公共空间",
        usageContext: "聊客厅、厨房等大家一起用的地方。",
        example: "Let's keep the shared space clean before people come over.",
        exampleTranslation: "有人来之前，我们把公共区域收拾干净吧。"
      },
      {
        slug: "roommates-give-me-a-heads-up",
        type: "expression",
        title: "Just give me a heads-up.",
        translation: "提前跟我说一声就行。",
        usageContext: "表示你接受某件事，但希望提前通知。",
        example: "I'm okay with guests. Just give me a heads-up next time.",
        exampleTranslation: "朋友来我没问题，下次提前跟我说一声就好。",
        cultureNote:
          "heads-up 在美国生活里非常高频，语气自然又不显得生硬。",
        textbookVersion: "Please inform me in advance.",
        naturalVersion: "Just give me a heads-up."
      }
    ],
    judgmentItems: [
      {
        prompt: "室友想带朋友来家里，你想说“可以，但提前说一声”，哪句更自然？",
        choices: [
          "Please inform me in advance.",
          "Just give me a heads-up."
        ],
        correctIndex: 1,
        explanation: "heads-up 既礼貌又生活化，非常适合室友场景。"
      }
    ]
  },
  {
    slug: "parties",
    title: "参加派对/聚会",
    subtitle: "Parties And Hangouts",
    description: "融入社交场合，轻松开启和延续对话。",
    roleplay: {
      npcRole: "student at a party",
      starter:
        "Hey, I don't think we've met before. What brought you here tonight?",
      objective: "自然自我介绍，接住寒暄并延展聊天。"
    },
    cards: [
      {
        slug: "parties-plus-one",
        type: "vocabulary",
        title: "plus-one",
        translation: "受邀一起参加活动的人",
        usageContext: "问活动是否能带朋友一起去。",
        example: "Is it okay if I bring a plus-one to the formal?",
        exampleTranslation: "正式活动我可以带一个同伴一起去吗？"
      },
      {
        slug: "parties-im-down",
        type: "expression",
        title: "I'm down.",
        translation: "我可以，我愿意去。",
        usageContext: "对别人提议表示爽快同意。",
        example: "If you all are heading downtown after this, I'm down.",
        exampleTranslation: "如果你们等会儿要去市区，我可以一起去。",
        cultureNote: "I'm down 是很常见的轻松同意表达，常出现在大学社交场景。",
        textbookVersion: "I am willing to go.",
        naturalVersion: "I'm down."
      }
    ],
    judgmentItems: [
      {
        prompt: "朋友问你要不要一起去 after-party，哪句听起来更自然？",
        choices: [
          "I am willing to go.",
          "I'm down."
        ],
        correctIndex: 1,
        explanation: "I'm down 更口语，也更像美国年轻人会说的话。"
      }
    ]
  }
];
