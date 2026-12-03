// Textos de la landing para agencias, estudios y plataformas de PI (EN y ZH).
// Páginas: /en/agencies-trademark-registration-argentina/ y
// /zh/agencies-trademark-registration-argentina/, un solo componente
// (src/components/AgenciasLanding.astro).
//
// Reglas de esta landing:
//   · Sin precios. El CTA es pedir la tabla de honorarios por email.
//   · Le habla a quien nos manda clientes, no al dueño de la marca: eso ya lo
//     hace /trademark-registration-argentina/, que se deja como está. Por eso
//     el H1, el title y los H2 no repiten los de esa página (canibalización).
//   · El chino lo revisó un traductor (zh-CN, terminología de agentes de marcas
//     de China continental). Cambiar un texto en chino = volver a revisarlo.
//   · La versión china no lleva WhatsApp (bloqueado en China): email y WeChat.

export const EMAIL = 'abogados@unamarca.com.ar';
export const WECHAT_ID = 'wxid_ubk3tvqqyuuj12';
export const SLUG = 'agencies-trademark-registration-argentina';

export type Lang = 'en' | 'zh';

export interface Resena { quote: string; name: string; mark: string; acta: string }

export interface AgenciasCopy {
  title: string;
  description: string;
  nav: { href: string; label: string }[];
  feeCta: string;
  feeSubject: string;
  emailCta: string;
  eyebrow: string;
  h1: string;
  h1Accent: string;
  sub: string;
  trust: string[];
  attyRole: string;
  s1Label: string; s1Title: string; s1Sub: string;
  facts: [string, string][];
  s2Label: string; s2Title: string; s2Sub: string; youReceive: string;
  steps: [string, string, string][];
  s3Label: string; s3Title: string;
  commitments: [string, string][];
  clientsTitle: string; clientsText: string;
  s4Label: string; s4Title: string; s4Sub: string; grantedAlt: string;
  reviews: Resena[];
  reviewsNote: string; actaLabel: string;
  s5Label: string; s5Title: string; s5Sub: string;
  way1Title: string; way1Sub: string; way1: string[];
  way2Title: string; way2Sub: string; way2: string[];
  feeBox: string;
  s6Label: string; s6Title: string;
  faqs: { q: string; a: string }[];
  endTitle: string; endText: string;
  contacts: { label: string; value: string; href?: string }[];
  /** QR de WeChat (public/img/wechat-qr.png). Sólo en la versión china. */
  wechatQr?: { alt: string; caption: string };
  footer: string;
  langSwitch: { current: string; other: string; otherHref: string };
  homeLabel: string;
}

const RESENAS_ACTAS = ['4792121', '4795753', '4791037'];

export const COPY: Record<Lang, AgenciasCopy> = {
  en: {
    title: 'Argentina Trademark Agent for IP Firms and Agencies | UnaMarca',
    description:
      'Your local associate before the INPI: clearance, filing, prosecution and maintenance of Argentine trademarks for IP firms, agencies and platforms. Billing in USD.',
    nav: [
      { href: '#how', label: 'How it works' },
      { href: '#commitments', label: 'Commitments' },
      { href: '#work', label: 'Work with us' },
      { href: '#faq', label: 'FAQ' },
    ],
    feeCta: 'Request our fee schedule',
    feeSubject: 'Fee schedule request',
    emailCta: 'Email us',
    eyebrow: 'Buenos Aires trademark firm · INPI Argentina',
    h1: 'Your trademark associate in Argentina,',
    h1Accent: 'filed and tracked end to end',
    sub: 'Your local representative before the INPI for IP firms, agencies and platforms: clearance, filing, prosecution and maintenance of Argentine trademarks.',
    trust: ['No notarization or apostille', 'No Argentine tax ID needed', 'Billed in USD, export invoice'],
    attyRole: 'Partner Attorney · Buenos Aires Bar (CPACF T° 138 F° 0515)',
    s1Label: 'Before you file',
    s1Title: 'Argentina at a glance',
    s1Sub: 'What a foreign owner needs to know before filing in Argentina.',
    facts: [
      ['Not in Madrid', 'Argentina is not in the Madrid Protocol. Foreign owners file through a local representative.'],
      ['Simple power of attorney', 'Signed by the owner. No notarization, no apostille.'],
      ['No local tax ID', 'Passport or company documents. Our office serves as legal address.'],
      ['One class per application', 'Each class is its own application, with its own number and fee.'],
      ['No use needed to file', 'No declaration or proof of use to apply. Paris Convention priority: 6 months.'],
      ['About two months to grant', 'Our unopposed 2026 filings were granted in 53 to 73 days.'],
      ['30 days to oppose', 'Third parties can oppose within 30 days of publication in the Bulletin.'],
      ['Ten years, renewable', 'A declaration of use is due between the fifth and sixth year after grant. We docket it on the day of grant.'],
    ],
    s2Label: 'Process',
    s2Title: 'How we work with you',
    s2Sub: 'Seven steps, with a clear deliverable at each one.',
    youReceive: 'You receive',
    steps: [
      ['Search', 'Availability search across the registry, by name and by logo.', 'A written opinion on the risk, before filing.'],
      ['Request', 'Mark, classes and owner, by API, spreadsheet or email.', 'Confirmation and the power of attorney to sign.'],
      ['Check', 'Goods and services matched to the INPI’s accepted terms.', 'The quote, with the official fee of the day.'],
      ['File', 'Reviewed and filed at the INPI.', 'The official filing receipt.'],
      ['Track', 'Status checked daily: publication, office actions, oppositions.', 'Notice of every event, with its deadline.'],
      ['Grant', 'Registration granted by the INPI.', 'The digital certificate.'],
      ['Maintain', 'Mid-term declaration of use and renewal docketed.', 'A reminder ahead of each date.'],
    ],
    s3Label: 'Commitments',
    s3Title: 'Our commitments to you',
    commitments: [
      ['1 business day', 'Every INPI event reported in English or Chinese, with its deadline.'],
      ['1 business day', 'From complete instructions to the official filing receipt.'],
      ['1 business day', 'Every email answered. Buenos Aires time, UTC−3.'],
    ],
    clientsTitle: 'Your clients stay yours',
    clientsText:
      'We never contact an owner you send us. All correspondence goes through you, and your clients are excluded from all our marketing.',
    s4Label: 'Track record',
    s4Title: 'Recently granted',
    s4Sub: 'Marks we filed for our clients, now registered by the INPI. Every review we have received is five stars.',
    grantedAlt: 'Trademarks filed by UnaMarca and granted by the INPI',
    reviews: [
      { quote: 'Excellent service and great willingness from the very first contact. The whole process was clear, quick and well explained.', name: 'Cesar Sebastián M.', mark: 'RAÍZ Bien Nuestro', acta: RESENAS_ACTAS[0] },
      { quote: 'Thank you for the fast and effective handling!', name: 'Guillermo José T.', mark: 'AUCHAR', acta: RESENAS_ACTAS[1] },
      { quote: 'Queries and filings are handled right away. That is what professionalism means.', name: 'Jairo David M.', mark: 'BARRA RPM', acta: RESENAS_ACTAS[2] },
    ],
    reviewsNote: 'Reviews translated from Spanish, published with each client’s consent.',
    actaLabel: 'Filing',
    s5Label: 'Work with us',
    s5Title: 'Two ways to work with us',
    s5Sub: 'Fixed fees in US dollars; official INPI fees billed at cost on the filing date.',
    way1Title: 'Attorney-reviewed filing',
    way1Sub: 'Send each case by email or spreadsheet.',
    way1: ['Clearance search across the full registry', 'Phonetic and image similarity', 'Written opinion on risk, classes and wording', 'Filing, prosecution and certificate'],
    way2Title: 'API integration',
    way2Sub: 'Plug Argentine trademarks straight into your own systems.',
    way2: ['Filings, renewals and declarations sent from your system', 'Clearance searches and status queries on demand', 'Events pushed to you as they happen', 'One key per partner, bearer-token access'],
    feeBox: 'Our fee schedule is sent on request.',
    s6Label: 'FAQ',
    s6Title: 'Questions from IP firms',
    faqs: [
      { q: 'What do you need from us to file?', a: 'The owner’s name and address, a passport or company documents, the mark (word or logo) and the goods and services. We send the power of attorney for the owner to sign.' },
      { q: 'Does the power of attorney need notarization or an apostille?', a: 'No. A simple power of attorney signed by the owner is enough.' },
      { q: 'How long does registration take?', a: 'Our unopposed 2026 filings were granted in 53 to 73 days. After publication in the Bulletin, third parties have 30 days to oppose.' },
      { q: 'What happens if there is an office action or an opposition?', a: 'We report it within one business day, with its deadline and our recommendation, and quote the response before doing any work.' },
      { q: 'Can a mark in Chinese characters be filed?', a: 'Yes. It is filed with an image of the mark. Many owners also file the Latin-script or pinyin version, which is what Argentine buyers will read. We advise case by case.' },
      { q: 'How do you bill?', a: 'In US dollars by bank transfer, with an export invoice. Official INPI fees are billed at cost on the filing date.' },
    ],
    endTitle: 'Send UnaMarca your next Argentine filing.',
    endText: 'No contract to start. Billing in US dollars by bank transfer, with an export invoice.',
    contacts: [
      { label: 'Email', value: EMAIL, href: `mailto:${EMAIL}` },
      { label: 'WhatsApp', value: '+54 9 11 4971-2224' },
      { label: 'Office', value: 'Seguí 4635, Buenos Aires, Argentina' },
    ],
    footer: 'UnaMarca · Trademark registration in Argentina',
    langSwitch: { current: 'EN', other: '中文', otherHref: `/zh/${SLUG}/` },
    homeLabel: 'Español',
  },

  zh: {
    title: '阿根廷商标注册代理_INPI当地律所直接办理 - UnaMarca',
    description:
      'UnaMarca是布宜诺斯艾利斯商标律师事务所，为知识产权代理机构提供阿根廷商标检索、申请、审查意见及异议跟踪、续展服务。委托书无需公证认证，美元结算。',
    nav: [
      { href: '#how', label: '服务流程' },
      { href: '#commitments', label: '服务承诺' },
      { href: '#work', label: '合作方式' },
      { href: '#faq', label: '常见问题' },
    ],
    feeCta: '索取收费标准',
    feeSubject: '索取收费标准 / Fee schedule request',
    emailCta: '发送邮件',
    eyebrow: '布宜诺斯艾利斯商标律师事务所 · 阿根廷INPI',
    h1: '阿根廷商标注册代理',
    h1Accent: '从检索到续展，全程跟进',
    sub: '我们是您在阿根廷国家工业产权局（INPI）的当地代理人，为中国及海外的知识产权代理机构、律所和平台提供阿根廷商标的检索、申请、审查跟踪与维护服务。',
    trust: ['无需公证或海牙认证', '无需阿根廷税号', '美元结算，开具出口发票'],
    attyRole: '合伙律师 · 布宜诺斯艾利斯首都律师协会会员（CPACF T° 138 F° 0515）',
    s1Label: '阿根廷概况',
    s1Title: '为什么马德里国际注册无法覆盖阿根廷',
    s1Sub: '外国申请人在阿根廷提交申请前需要了解的要点。',
    facts: [
      ['不适用马德里体系', '阿根廷不是《马德里议定书》成员国，外国申请人须通过当地代理人提交申请。'],
      ['委托书签字即可', '由申请人签字即可，无需公证或海牙认证。'],
      ['无需当地税号', '提供护照或公司文件即可，我所地址可作为法定送达地址。'],
      ['一标一类', '每个类别为一件独立申请，单独编号、单独缴费，不支持一标多类。'],
      ['申请无需使用证明', '申请时无需提交使用声明或证据。可主张《巴黎公约》优先权，期限6个月。'],
      ['约两个月核准注册', '我们2026年提交且无异议的申请，均在53至73天内核准注册。'],
      ['30天异议期', '商标在《商标公报》公告之日起30天内，第三方可提出异议。'],
      ['有效期十年，可续展', '核准注册后第五年至第六年之间须提交中期使用声明。我们在核准当天即将该期限纳入期限监控。'],
    ],
    s2Label: '服务流程',
    s2Title: '阿根廷商标注册流程',
    s2Sub: '七个步骤，每一步都有明确交付。',
    youReceive: '您将收到',
    steps: [
      ['检索', '在INPI商标数据库中按文字和图形进行近似检索。', '提交前的书面风险意见。'],
      ['委托', '通过API、表格或邮件发送商标、类别和申请人信息。', '确认函及待签署的委托书。'],
      ['核对', '将商品和服务对应到INPI认可的标准名称。', '报价，含当日官费。'],
      ['提交', '经律师审核后向INPI提交。', '官方申请回执。'],
      ['跟踪', '每日查询状态：公告、审查意见、异议。', '每项进展的通知及相应期限。'],
      ['核准', 'INPI核准注册。', '电子注册证书。'],
      ['维护', '中期使用声明及续展期限纳入期限监控。', '每个期限届满前的提前提醒。'],
    ],
    s3Label: '服务承诺',
    s3Title: '我们的承诺',
    commitments: [
      ['1个工作日', 'INPI的每项官方进展均以中文或英文报告，并注明期限。'],
      ['1个工作日', '从收到完整指示到取得官方申请回执。'],
      ['1个工作日', '所有邮件均及时回复。布宜诺斯艾利斯时间（UTC−3），比北京时间晚11小时。'],
    ],
    clientsTitle: '您的客户始终是您的客户',
    clientsText: '我们绝不联系您转来的权利人。所有往来均通过您进行，您的客户也不会出现在我们的任何营销活动中。',
    s4Label: '业绩',
    s4Title: '近期核准注册',
    s4Sub: '我们为客户提交、现已由INPI核准注册的商标。我们收到的每一条评价都是五星。',
    grantedAlt: 'UnaMarca提交并经INPI核准注册的商标',
    reviews: [
      { quote: '从第一次联系起就服务周到、态度积极。整个流程清晰、高效，解释也很到位。', name: 'Cesar Sebastián M.', mark: 'RAÍZ Bien Nuestro', acta: RESENAS_ACTAS[0] },
      { quote: '感谢快速而高效的办理！', name: 'Guillermo José T.', mark: 'AUCHAR', acta: RESENAS_ACTAS[1] },
      { quote: '咨询和办理都非常迅速，这就是专业。', name: 'Jairo David M.', mark: 'BARRA RPM', acta: RESENAS_ACTAS[2] },
    ],
    reviewsNote: '评价译自西班牙语，经客户同意发布。',
    actaLabel: '申请号',
    s5Label: '合作方式',
    s5Title: '两种合作方式',
    s5Sub: '代理费以美元固定计价；INPI官费按提交当日实际金额收取。',
    way1Title: '按件委托（律师审核）',
    way1Sub: '通过邮件或表格发送每件案件。',
    way1: ['全库商标检索', '读音近似及图形近似检索', '关于风险、类别及商品/服务项目描述的书面意见', '提交、审查跟踪及注册证书'],
    way2Title: 'API对接',
    way2Sub: '将阿根廷商标业务直接接入您的系统。',
    way2: ['从您的系统直接提交申请、续展和使用声明', '按需检索和查询状态', '事件发生即推送通知', '每个合作方独立API密钥，采用Bearer Token认证'],
    feeBox: '收费标准可应要求提供。',
    s6Label: '常见问题',
    s6Title: '阿根廷商标注册常见问题',
    faqs: [
      { q: '提交申请需要我们提供什么？', a: '申请人名称和地址、护照或公司文件、商标（文字或图形）以及商品和服务。我们会发送委托书供申请人签署。' },
      { q: '委托书需要公证或海牙认证吗？', a: '不需要。申请人签字的简单委托书即可。' },
      { q: '注册需要多长时间？', a: '我们2026年提交且无异议的申请，均在53至73天内核准注册。商标在《商标公报》公告之日起，第三方有30天的异议期。' },
      { q: '如果收到审查意见或异议怎么办？', a: '我们会在1个工作日内通知您，附上期限和处理建议，并在开始答复前提供报价。' },
      { q: '中文商标可以在阿根廷提交申请吗？', a: '可以。提交时附商标图样。许多权利人还会同时申请拉丁字母或拼音版本，这是阿根廷消费者能够识读的版本。我们会根据具体情况提供建议。' },
      { q: '如何结算？', a: '以美元通过银行转账结算，并开具出口发票。INPI官费按提交当日实际金额收取。' },
    ],
    endTitle: '将您的下一件阿根廷商标申请交给UnaMarca。',
    endText: '无需签约即可开始。美元银行转账结算，开具出口发票。',
    contacts: [
      { label: '邮箱', value: EMAIL, href: `mailto:${EMAIL}` },
      { label: '微信', value: WECHAT_ID },
      { label: '地址', value: 'Seguí 4635, Buenos Aires, Argentina' },
    ],
    wechatQr: { alt: 'UnaMarca微信二维码', caption: '微信扫一扫，添加好友' },
    footer: 'UnaMarca · 阿根廷商标注册',
    langSwitch: { current: '中文', other: 'EN', otherHref: `/en/${SLUG}/` },
    homeLabel: 'Español',
  },
};
