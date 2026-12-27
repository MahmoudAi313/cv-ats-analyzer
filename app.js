(() => {
  'use strict';

  const CONSULTANT_NAME = 'أ. محمود إبراهيم';
  const WHATSAPP_INTL = '201282972300';
  const WHATSAPP_LOCAL = '01282972300';
  const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

  // اختياري: لتفعيل إحصائيات حقيقية لعدد الزوار والفحوصات مجاناً (بدون إرسال أي نص من الـ CV)
  // 1) GoatCounter مجاني: سجّل على goatcounter.com وحط رابط count بتاعك هنا
  // 2) Google Analytics 4: حط Measurement ID بتاعك زي 'G-XXXXXXXXXX'
  const ANALYTICS_CONFIG = {
    goatCounterUrl: '', // بعد إنشاء حساب GoatCounter ضع هنا رابط العدّ مثل https://YOURCODE.goatcounter.com/count
    gaMeasurementId: '',
  };

  const PDFJS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
  const PDFJS_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const MAMMOTH_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js';
  const scriptPromises = new Map();

  function loadScriptOnce(src) {
    if (scriptPromises.has(src)) return scriptPromises.get(src);
    const p = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => {
        scriptPromises.delete(src);
        reject(new Error('تعذر تحميل أداة قراءة الملف. تأكد من الإنترنت أو جرّب لصق النص مباشرة.'));
      };
      document.head.appendChild(s);
    });
    scriptPromises.set(src, p);
    return p;
  }

  async function ensurePdfJs() {
    if (!window.pdfjsLib) await loadScriptOnce(PDFJS_CDN);
    if (window.pdfjsLib) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
    }
    return window.pdfjsLib;
  }

  async function ensureMammoth() {
    if (!window.mammoth) await loadScriptOnce(MAMMOTH_CDN);
    return window.mammoth;
  }

  const $ = (id) => document.getElementById(id);

  const state = {
    mode: 'upload',
    selectedFile: null,
    lastReport: null,
    lastInputContext: null,
  };

  // Anonymous analytics tracker (NEVER sends CV text, names, or contact info)
  function trackEvent(eventName, title) {
    try {
      if (ANALYTICS_CONFIG.goatCounterUrl) {
        const params = new URLSearchParams({
          p: `/event/${eventName}`,
          t: title || eventName,
          rnd: String(Math.random()),
        });
        const img = new Image();
        img.src = `${ANALYTICS_CONFIG.goatCounterUrl}?${params.toString()}`;
      }
      if (typeof window.gtag === 'function' && ANALYTICS_CONFIG.gaMeasurementId) {
        window.gtag('event', eventName);
      }
    } catch {
      // Analytics must never interrupt UX
    }
  }

  // Sample CVs
  const SAMPLES = {
    strong: {
      fileName: 'Omar-Khaled-Frontend-CV.pdf',
      role: 'Frontend Developer',
      name: 'عمر خالد',
      jd: 'Frontend Developer with 3+ years experience in React, TypeScript, JavaScript, HTML, CSS, REST APIs, Git, responsive design, performance optimization, Agile, unit testing.',
      text: `Omar Khaled
Cairo, Egypt | omar.khaled.dev@gmail.com | +20 100 555 0198
linkedin.com/in/omarkhaled | github.com/omarkhaled

PROFESSIONAL SUMMARY
Results-driven Frontend Developer with 4 years of experience building scalable web applications using React, TypeScript, and modern CSS. Improved core web vitals and conversion rates across high-traffic SaaS platforms.

WORK EXPERIENCE
Senior Frontend Developer | NileTech Solutions | 2022 - Present
- Architected and built 12+ reusable React and TypeScript UI components, reducing feature delivery time by 35%.
- Optimized bundle size and caching strategies, improving page load speed by 48% and serving 120,000+ monthly users.
- Collaborated with backend teams to integrate REST APIs and implemented automated unit testing with 85% coverage.
- Mentored 3 junior engineers in Agile sprints, Git workflows, and responsive design best practices.

Frontend Developer | Delta Digital | 2020 - 2022
- Developed responsive landing pages and customer dashboards using JavaScript, HTML5, and CSS3, increasing lead submissions by 28%.
- Resolved 90+ cross-browser compatibility bugs and streamlined QA handoffs.

EDUCATION
B.Sc. in Computer Science | Cairo University | 2016 - 2020

TECHNICAL SKILLS
React, TypeScript, JavaScript, HTML5, CSS3, REST APIs, Git, Agile, Performance Optimization, Responsive Design, SQL, Figma

CERTIFICATIONS & LANGUAGES
Meta Front-End Developer Certificate (2023)
Arabic (Native), English (Fluent)`,
    },
    weak: {
      fileName: 'cv (1) final.pdf',
      role: 'موظف مبيعات وخدمة عملاء',
      name: 'كريم علي',
      jd: 'Sales Representative with experience in CRM, negotiation, lead generation, customer service, Excel, targets, closing deals, communication skills.',
      text: `Kareem
cool_boy_99@hotmail.com

i am a hard worker and fast learner team player looking for a good opportunity in any company. I worked very hard in my previous job and I always try my best to help people.

worked on selling products
responsible for answering phone calls
helped customers in the shop
done some the the excel sheets

faculty of commerce`,
    },
    arabic: {
      fileName: 'Sara-Mansour-HR-CV.pdf',
      role: 'أخصائية موارد بشرية',
      name: 'سارة منصور',
      jd: 'أخصائي موارد بشرية لديه خبرة في التوظيف، المقابلات الشخصية، شؤون العاملين، الرواتب، تقييم الأداء، Excel، قانون العمل المصري، التدريب والتطوير.',
      text: `سارة منصور
القاهرة، مصر | sara.mansour@gmail.com | 01012345678
linkedin.com/in/saramansour

نبذة عني
أخصائية موارد بشرية بخبرة 3 سنوات في التوظيف واستقطاب الكفاءات وشؤون العاملين داخل شركات متوسطة وكبيرة، مع شغف ببناء بيئة عمل منظمة وتحسين تجربة الموظفين.

الخبرات العملية
أخصائية موارد بشرية | شركة النور للتجارة | 2022 - حتى الآن
- أدرت دورة التوظيف الكاملة وتعيين أكثر من 65 موظفاً في أقسام المبيعات والتشغيل خلال عام واحد.
- قللت مدة إغلاق الوظائف الشاغرة بنسبة 30% عبر تطوير قنوات الاستقطاب وإجراء المقابلات الشخصية المنظمة.
- نظمت ملفات شؤون العاملين وراجعت الحضور والانصراف والرواتب لـ 180 موظفاً بدقة 99%.
- شاركت في تصميم برامج التدريب والتطوير وتقييم الأداء الربع سنوي.

منسقة موارد بشرية | شركة المتحدة | 2021 - 2022
- ساهمت في تنسيق المقابلات وإعداد عقود العمل والتأمينات الاجتماعية وفقاً لقانون العمل المصري.
- طورت تقارير شهرية باستخدام Excel لمتابعة معدلات دوران الموظفين.

التعليم
بكالوريوس تجارة (إدارة أعمال) | جامعة عين شمس | 2020

المهارات
التوظيف، المقابلات الشخصية، شؤون العاملين، الرواتب، Excel، قانون العمل المصري، التواصل الفعال، التدريب والتطوير، اللغة الإنجليزية جيد جداً`,
    },
  };

  // Dictionaries
  const STOP_WORDS = new Set([
    'the','and','for','with','that','this','from','your','will','have','has','are','was','were','been','being',
    'you','our','their','they','them','about','into','over','after','before','more','less','than','then','when',
    'where','what','which','who','how','why','can','could','should','would','may','might','must','also','such',
    'other','some','any','all','each','every','both','between','through','during','using','used','use','work',
    'working','ability','strong','good','excellent','experience','years','year','role','position','job','company',
    'team','looking','seeking','required','requirements','preferred','plus','responsibilities','include','including',
    'knowledge','understanding','skills','skill','familiar','minimum','degree','bachelor','master','related','field',
    'based','per','day','week','month','high','new','well','make','made','very','just','like','need','needs','etc',
    'not','but','its','out','off','via','within','across','under','above','while','since','until','only',
    'في','من','إلى','على','عن','مع','هذا','هذه','ذلك','تلك','التي','الذي','الذين','او','أو','ثم','كما',
    'لكن','بل','حتى','منذ','خلال','عند','لدى','لدي','لديه','لديها','أن','إن','كان','كانت','يكون','تكون','تم',
    'قد','لا','لم','لن','ما','هو','هي','هم','نحن','أنا','أنت','بشكل','جميع','كل','بعض','غير','بين','بعد','قبل',
    'حول','ضد','دون','وفق','وفقا','وفقاً','مثل','أي','أية','ذات','خبرة','سنوات','سنة','عام','عمل','وظيفة','مطلوب',
    'شركة','فريق','قدرة','القدرة','إجادة','مهارات','مهارة','مجال','مؤهل','درجة','عالي','جيد','جداً','جدا','ممتاز',
  ]);

  const ACTION_VERBS_EN = [
    'achieved','administered','analyzed','architected','automated','built','closed','collaborated','conducted',
    'coordinated','created','decreased','delivered','designed','developed','directed','drove','engineered',
    'enhanced','established','exceeded','executed','expanded','generated','grew','implemented','improved','increased',
    'initiated','integrated','launched','led','managed','mentored','negotiated','optimized','orchestrated',
    'organized','oversaw','planned','prepared','produced','reduced','resolved','restructured','revamped','saved',
    'scaled','spearheaded','streamlined','supervised','supported','trained','transformed','upgraded','validated',
  ];

  const ACTION_VERBS_AR = [
    'أدرت','إدارة','طورت','تطوير','صممت','تصميم','نفذت','تنفيذ','حققت','تحقيق','زدت','زيادة','قللت','تقليل',
    'حسنت','تحسين','بنيت','بناء','حللت','تحليل','أطلقت','إطلاق','ساهمت','نظمت','تنظيم','دربت','تدريب',
    'أشرفت','إشراف','أنشأت','إنشاء','قدت','قيادة','خفضت','تخفيض','رفعت','رفع','ابتكرت','عالجت','تابعت',
    'أعددت','إعداد','نسقت','تنسيق','خططت','تخطيط','راجعت','مراجعة','توليت','ساعدت','سلمت','شاركت','فحصت','أنجزت',
  ];

  const WEAK_PHRASES = [
    { re: /\bresponsible for\b/i, label: 'responsible for', fix: 'بدل "responsible for" ابدأ بفعل قوي + نتيجة: "Managed 30+ daily requests reducing wait time by 20%"' },
    { re: /\bworked on\b/i, label: 'worked on', fix: 'بدل "worked on" وضّح دورك الفعلي: "Built / Developed / Coordinated..."' },
    { re: /\bhard\s*worker\b/i, label: 'hard worker', fix: 'احذف الوصف العام وأثبت التزامك بإنجاز رقمي مثل تحقيق التارجت بنسبة 110%' },
    { re: /\bfast\s*learner\b/i, label: 'fast learner', fix: 'بدل "fast learner" اذكر أداة أو مهارة تعلمتها وطبقتها في مشروع فعلي' },
    { re: /\bteam\s*player\b/i, label: 'team player', fix: 'بدل "team player" اكتب مثال تعاون: "Collaborated with a 6-member team to deliver..."' },
    { re: /\bdone some\b|\bdid some\b/i, label: 'done some', fix: 'عبارة ضعيفة جداً — استبدلها بـ "Prepared / Created / Maintained" مع عدد أو نتيجة' },
    { re: /\bhelped\b/i, label: 'helped', fix: 'بدل "helped" استخدم فعل أدق مثل "Assisted / Supported / Resolved" مع النتيجة' },
    { re: /العمل تحت الضغط|تحمل ضغط العمل/, label: 'العمل تحت الضغط / تحمل ضغط العمل', fix: 'عبارة مستهلكة جداً في السوق المصري — استبدلها بمثال حقيقي: "إدارة أكثر من 40 طلب يومياً بدقة 98%"' },
    { re: /باحث عن عمل/, label: 'باحث عن عمل', fix: 'اكتب نبذة مهنية تحدد تخصصك وقيمتك للشركة بدل "باحث عن عمل"' },
    { re: /مسؤول عن/, label: 'مسؤول عن', fix: 'بدل "مسؤول عن" ابدأ بفعل إنجاز: "أدرت / نفذت / حققت..." مع رقم واضح' },
    { re: /شخص طموح/, label: 'شخص طموح', fix: 'استبدلها بهدف مهني محدد أو إنجاز عملي يوضح طموحك' },
    { re: /العمل ضمن فريق|روح الفريق/, label: 'العمل ضمن فريق / روح الفريق', fix: 'اذكر موقف تعاون فعلي وحجم الفريق والنتيجة بدلاً من الجملة العامة' },
    { re: /سريع التعلم/, label: 'سريع التعلم', fix: 'اذكر أداة أو كورس أو برنامج تعلمته وطبقته فعلياً في الشغل أو مشروع التخرج' },
    { re: /أجيد التعامل مع الكمبيوتر|استخدام النت|ممتاز في استخدام النت/, label: 'أجيد التعامل مع الكمبيوتر / النت', fix: 'معلومة بديهية اليوم — استبدلها بمهارات محددة مثل Excel (Pivot Tables, VLOOKUP) أو Google Workspace' },
    { re: /أرغب في العمل لديكم|سأكون إضافة لفريقكم|براتب مجزي/, label: 'أرغب في العمل لديكم / براتب مجزي', fix: 'احذف عبارات الاستجداء أو طلب الراتب من الـ CV وركّز على ما ستضيفه للشركة' },
  ];

  // Egyptian + regional job market skills dictionary (deduplicated)
  const GENERAL_SKILLS = [
    // Office & Data
    'excel','pivot table','vlookup','xlookup','word','powerpoint','office','google sheets','power bi','tableau','looker','data analysis','sql','postgresql','mysql','mongodb','reporting',
    // Accounting, Finance & Egyptian Tax
    'accounting','bookkeeping','taxation','finance','budgeting','auditing','cost accounting','quickbooks','peachtree','sage','odoo','sap','erp','cma','acca','ifrs','socpa',
    'المحاسبة','المالية','القيود اليومية','شجرة الحسابات','القوائم المالية','ميزان المراجعة','الفاتورة الإلكترونية','الإيصال الإلكتروني','بوابة الضرائب','ضريبة القيمة المضافة','كسب العمل','الخصم والتحصيل','التسويات البنكية','المراجعة الداخلية','التكاليف','الخزينة','العهد','الضرائب','تقارير مالية',
    // HR & Admin (Egypt)
    'hr','recruitment','talent acquisition','payroll','onboarding','performance appraisal','employee relations','kpis','okrs','admin','office management',
    'موارد بشرية','التوظيف','استقطاب الكفاءات','شؤون العاملين','كعب العمل','مسوغات التعيين','التأمينات الاجتماعية','استمارة 1','استمارة 6','الرواتب','قانون العمل المصري','تقييم الأداء','التدريب والتطوير','المقابلات','سكرتارية','أرشفة','إدارة المكاتب',
    // Sales, Telesales, Real Estate, Medical Rep & Call Center
    'sales','telesales','cold calling','lead generation','closing deals','account management','b2b','b2c','negotiation','crm','salesforce','hubspot','real estate','medical rep','customer service','customer support','technical support','call center','bpo','zendesk',
    'المبيعات','التارجت','تيليسيلز','تلي سيلز','مبيعات خارجية','مبيعات داخلية','عقارات','مندوب دعاية','صيدليات','كول سنتر','خدمة العملاء','التفاوض','التواصل','إدارة فرق',
    // Digital Marketing, Content, E-commerce & Creative
    'digital marketing','marketing','media buying','meta ads','facebook ads','instagram ads','tiktok ads','snapchat ads','google ads','google analytics','ga4','seo','sem','social media','content writing','copywriting','moderation','shopify','woocommerce','salla','zid',
    'figma','ui/ux','photoshop','illustrator','premiere','after effects','capcut','canva',
    'التسويق','التسويق الإلكتروني','ميديا باير','مودريشن','كتابة المحتوى','إدارة الصفحات','تحليل المنافسين','تصميم جرافيك','مونتاج',
    // Engineering, Contracting & Quality (Egypt)
    'autocad','revit','bim','primavera','ms project','etabs','sap2000','safe','civil 3d','navisworks','solidworks','matlab','plc','scada','qa/qc','hse','iso','lean','six sigma',
    'مكتب فني','تنفيذ مواقع','حصر كميات','مستخلصات','مقاولات','جودة','سلامة وصحة مهنية','إدارة المشاريع',
    // Tech & Software
    'python','django','fastapi','javascript','typescript','react','next.js','node.js','java','spring boot','c#','.net','c++','php','laravel','flutter','dart','html','css','tailwind','git','github','rest api','aws','azure','docker','kubernetes','agile','scrum','jira','testing','selenium','cypress','qa',
    'برمجة',
    // Supply Chain, Logistics, Healthcare, Legal & Languages
    'supply chain','logistics','procurement','inventory','import','export','customs clearance','english','french','german',
    'مشتريات','تخليص جمركي','شحن دولي','استيراد وتصدير','سلاسل الإمداد','تخطيط الإنتاج','إدارة المخازن','اللوجستيات','صيدلة','تمريض','شؤون قانونية','صياغة عقود','محاماة','تدريس','ترجمة','تدقيق لغوي',
  ];

  // Egyptian governorates, Greater Cairo hubs, and Gulf remote markets
  const EGYPT_LOCATION_RE = /(cairo|new cairo|fifth settlement|nasr city|maadi|heliopolis|dokki|mohandessin|shubra|helwan|6th of october|october|sheikh zayed|zayed|giza|alexandria|mansoura|tanta|zagazig|ismailia|port said|suez|beni suef|faiyum|fayoum|minya|assiut|sohag|qena|luxor|aswan|hurghada|sharm|damietta|kafr el sheikh|damanhur|shibin|banha|obour|badr|10th of ramadan|sadat|smart village|egypt|riyadh|jeddah|dubai|abu dhabi|doha|kuwait|القاهرة|القاهرة الجديدة|التجمع|مدينة نصر|المعادي|مصر الجديدة|المهندسين|الدقي|شبرا|حلوان|أكتوبر|الشيخ زايد|العاصمة الإدارية|القرية الذكية|العاشر من رمضان|العبور|بدر|السادات|الجيزة|الإسكندرية|الاسكندرية|مصر|المنصورة|طنطا|الزقازيق|الإسماعيلية|الاسماعيلية|بورسعيد|السويس|بني سويف|الفيوم|المنيا|أسيوط|اسيوط|سوهاج|قنا|الأقصر|اسوان|أسوان|الغردقة|شرم الشيخ|دمياط|كفر الشيخ|دمنهور|شبين الكوم|بنها|الرياض|جدة|دبي|أبوظبي|الدوحة|الكويت)/i;

  // Normal Arabic CV indicator keywords for reversed-text detection
  const AR_PROBE_WORDS = ['خبرة','خبرات','مهارات','تعليم','التعليم','العملية','المهارات','نبذة','ملخص','بكالوريوس','جامعة','شركة','القاهرة','مصر','التوظيف','المبيعات','المحاسبة','التسويق','شهادات','دورات','مشاريع','التواصل','موظف','إدارة','الرواتب'];

  // Utility helpers
  // Visitor counter: لا يعرض رقمًا افتراضيًا. يحتاج رابط GoatCounter الحقيقي.
  function initVisitorCounter() {
    const target = $('visitorCountValue');
    const endpoint = ANALYTICS_CONFIG.goatCounterUrl;
    if (!target || !endpoint || endpoint.includes('YOURCODE')) return;
    const script = document.createElement('script');
    script.src = 'https://gc.zgo.at/count.js';
    script.async = true;
    script.dataset.goatcounter = endpoint;
    script.onload = () => {
      if (window.goatcounter && typeof window.goatcounter.visit_count === 'function') {
        window.goatcounter.visit_count({
          append: '#visitorCountValue',
          path: 'TOTAL',
          type: 'html',
          no_branding: true,
          attr: { class: 'goatcounter-total' }
        });
      }
    };
    script.onerror = () => { target.textContent = 'العداد غير متاح مؤقتًا'; };
    document.head.appendChild(script);
  }

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  function showError(msg) {
    const el = $('errorBanner');
    el.textContent = msg;
    el.classList.remove('hidden');
  }

  function hideError() {
    $('errorBanner').classList.add('hidden');
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function truncate(str, max = 95) {
    const s = String(str || '').trim().replace(/\s+/g, ' ');
    return s.length > max ? `${s.slice(0, max)}…` : s;
  }

  function normalizeText(text) {
    return text
      .replace(/\r/g, '\n')
      .replace(/\u00a0/g, ' ')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  // Reverse only Arabic character sequences per line so English words & numbers stay untouched
  function reverseArabicRuns(rawText) {
    return rawText
      .split('\n')
      .map((line) => line.replace(/[\u0600-\u06FF]+/g, (seg) => [...seg].reverse().join('')))
      .join('\n');
  }

  // Detect common PDF Arabic text extraction failures (reversed, spaced/isolated letters, corrupted CMap)
  function inspectArabicTextIntegrity(rawText) {
    const replacementCount = (rawText.match(/\uFFFD/g) || []).length;
    if (replacementCount >= 4) {
      return {
        issue: 'corrupted',
        title: 'تنبيه: حروف غير مفهومة داخل ملف الـ PDF (خط تالف)',
        desc: `تم رصد ${replacementCount} رمز تالف أثناء استخراج النص. ده معناه إن خط الملف بيطلع مشفر في أنظمة الـ ATS — الأفضل تصديره من Word أو Google Docs أو لصق النص يدوياً.`,
      };
    }

    const arChars = (rawText.match(/[\u0600-\u06FF]/g) || []).length;
    if (arChars < 20) return null;

    // 1. Check for disconnected/spaced Arabic letters (e.g. "ا ل خ ب ر ة")
    const spacedMatches = rawText.match(/(?:[\u0600-\u06FF][ \t]+){4,}[\u0600-\u06FF]/g) || [];
    if (spacedMatches.length >= 2 || (spacedMatches[0] && spacedMatches[0].replace(/[ \t]+/g, '').length >= 8)) {
      return {
        issue: 'spaced',
        title: 'تنبيه: الحروف العربية مفككة ومتباعدة في الملف',
        desc: 'تم استخراج الحروف العربية منفصلة بمسافات (مشكلة مشهورة في PDF المصممة على Canva أو Illustrator). أغلب أنظمة الـ ATS مش هتقرأ الكلمات صح — الأفضل إعادة تصديره من Word أو لصق النص يدوياً.',
      };
    }

    // 2. Check for reversed Arabic words (e.g. "ةريبخ" instead of "خبرة")
    let normalHits = 0;
    let reversedHits = 0;
    for (const w of AR_PROBE_WORDS) {
      if (rawText.includes(w)) normalHits++;
      const rev = [...w].reverse().join('');
      if (rev !== w && rawText.includes(rev)) reversedHits++;
    }
    if (reversedHits >= 2 && reversedHits > normalHits) {
      return {
        issue: 'reversed',
        title: 'تنبيه: النص العربي مستخرج معكوساً من ملف الـ PDF',
        desc: `رصدنا كلمات عربية معكوسة (${reversedHits} كلمة) — ده بيحصل غالباً في بعض ملفات PDF العربية. اضغط الزر ده عشان نعكس الحروف ونعيد التحليل بدقة، مع توصية بإعادة تصدير الملف من Word للـ ATS.`,
      };
    }

    return null;
  }

  function tokenizeKeywords(text) {
    const cleaned = text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}+#.\s/-]/gu, ' ')
      .replace(/[\/]/g, ' ');
    const raw = cleaned.split(/\s+/).filter(Boolean);
    const freq = new Map();
    for (const token of raw) {
      const t = token.replace(/^[-.]+|[-.]+$/g, '');
      if (t.length < 2 || /^\d+$/.test(t) || STOP_WORDS.has(t)) continue;
      freq.set(t, (freq.get(t) || 0) + 1);
    }
    return [...freq.entries()]
      .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
      .map(([word]) => word);
  }

  // Detect approximate section name for each line to give EXACT error locations
  function tagLinesWithSections(rawText) {
    const headingPatterns = [
      { name: 'الملخص / النبذة', re: /^(summary|professional summary|objective|profile|about me|career summary|نبذة|نبذة عني|ملخص|ملخص مهني|الهدف الوظيفي)\s*:?$/i },
      { name: 'الخبرات العملية', re: /^(experience|work experience|work history|employment|career history|internships?|الخبرة|الخبرات|الخبرات العملية|التاريخ الوظيفي|التدريب العملي)\s*:?$/i },
      { name: 'التعليم والمؤهل', re: /^(education|academic|academic background|التعليم|المؤهل|المؤهل الدراسي)\s*:?$/i },
      { name: 'المهارات', re: /^(skills|technical skills|core competencies|soft skills|المهارات|المهارات التقنية|الكفاءات)\s*:?$/i },
      { name: 'المشاريع', re: /^(projects|selected projects|المشاريع|مشاريع)\s*:?$/i },
      { name: 'الشهادات واللغات', re: /^(certifications?|certificates?|courses?|languages?|training|الشهادات|الدورات|الكورسات|اللغات)\s*:?$/i },
    ];

    const lines = rawText.replace(/\r/g, '\n').split('\n');
    let currentSection = 'أعلى السيرة (Header)';
    return lines.map((raw, idx) => {
      const trimmed = raw.trim();
      for (const hp of headingPatterns) {
        if (trimmed && trimmed.length <= 42 && hp.re.test(trimmed)) {
          currentSection = hp.name;
          break;
        }
      }
      return { num: idx + 1, text: trimmed, section: currentSection };
    });
  }

  // File parsing (100% client-side) + PDF multi-column layout detection
  async function extractTextFromFile(file) {
    const name = file.name.toLowerCase();

    if (name.endsWith('.txt') || name.endsWith('.md')) {
      return { text: await file.text(), pageCount: null, multiColumnPages: 0 };
    }

    if (name.endsWith('.pdf')) {
      const pdfjsLib = await ensurePdfJs();
      if (!pdfjsLib) {
        throw new Error('تعذر تحميل قارئ ملفات PDF. تأكد من اتصالك بالإنترنت أو جرّب تبويب "لصق النص مباشرة".');
      }
      const buffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
      const pages = [];
      let multiColumnPages = 0;

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 1 });
        const content = await page.getTextContent();

        // Group text items by rounded Y coordinate to rebuild realistic lines & preserve reading order
        const lineBuckets = new Map();
        let leftColCount = 0;
        let rightColCount = 0;
        const midX = viewport.width / 2;

        for (const item of content.items) {
          const str = (item.str || '').trim();
          if (!str) continue;
          const x = item.transform[4];
          const y = Math.round(item.transform[5] / 5) * 5;
          if (!lineBuckets.has(y)) lineBuckets.set(y, []);
          lineBuckets.get(y).push({ x, str });

          // Heuristic for 2-column layout detection
          if (item.width > 12 && str.length > 3) {
            if (x < midX - 60 && x + item.width < midX + 5) leftColCount++;
            else if (x > midX + 20) rightColCount++;
          }
        }

        // Check if substantial distinct blocks sit side-by-side on the same Y lines
        let splitLines = 0;
        for (const items of lineBuckets.values()) {
          if (items.length < 2) continue;
          items.sort((a, b) => a.x - b.x);
          for (let j = 1; j < items.length; j++) {
            const gap = items[j].x - items[j - 1].x;
            if (gap > viewport.width * 0.4 && items[j - 1].str.length > 4 && items[j].str.length > 4) {
              splitLines++;
              break;
            }
          }
        }
        if (splitLines >= 5 && leftColCount >= 6 && rightColCount >= 6) {
          multiColumnPages++;
        }

        const sortedYs = [...lineBuckets.keys()].sort((a, b) => b - a);
        const rebuiltLines = sortedYs.map((y) => {
          const items = lineBuckets.get(y);
          const lineText = items.map((p) => p.str).join(' ');
          const arabicChars = (lineText.match(/[\u0600-\u06FF]/g) || []).length;
          const latinChars = (lineText.match(/[a-zA-Z]/g) || []).length;
          // Arabic lines are generally read right-to-left; English lines left-to-right.
          items.sort((a, b) => arabicChars > latinChars ? b.x - a.x : a.x - b.x);
          return items.map((p) => p.str).join(' ');
        });
        pages.push(rebuiltLines.join('\n'));
      }
      return { text: pages.join('\n\n'), pageCount: pdf.numPages, multiColumnPages };
    }

    if (name.endsWith('.docx')) {
      const mammoth = await ensureMammoth();
      if (!mammoth) {
        throw new Error('تعذر تحميل قارئ ملفات DOCX. تأكد من اتصالك بالإنترنت أو جرّب تبويب "لصق النص مباشرة".');
      }
      const buffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer: buffer });
      return { text: result.value || '', pageCount: null, multiColumnPages: 0 };
    }

    throw new Error('صيغة الملف غير مدعومة حالياً. يرجى رفع ملف PDF أو DOCX أو TXT.');
  }

  // Deep ATS Analyzer v2.2 (6 categories = 100 pts, exact line/section locations, quotes & fixes)
  function analyzeCV({ rawText, fileName, targetRole, jobDescription, userName, pageCount, multiColumnPages = 0 }) {
    const taggedLines = tagLinesWithSections(rawText);
    const nonEmptyLines = taggedLines.filter((l) => l.text.length > 0);
    const text = normalizeText(rawText);
    const lower = text.toLowerCase();
    const words = text ? text.split(/\s+/).filter(Boolean) : [];
    const wordCount = words.length;
    const isMostlyArabic = ((text.match(/[\u0600-\u06FF]/g) || []).length > (text.match(/[a-zA-Z]/g) || []).length);

    const findings = [];
    const addFinding = ({ severity, category, location, title, detail, quote = '', fix = '', impactPts = 0 }) => {
      findings.push({ severity, category, location, title, detail, quote, fix, impactPts });
    };

    const findLineMatching = (re) => nonEmptyLines.find((l) => re.test(l.text));

    // --- 1. Contact Info (15 pts) ---
    let contactScore = 0;
    const emailRe = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
    const phoneRe = /(?:\+?20[\s-]?1[0125][\s-]?\d{4}[\s-]?\d{4}|0?1[0125][\s-]?\d{4}[\s-]?\d{4}|\+?\d{1,3}[\s.-]?\(?\d{2,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,4})/;
    const emailMatch = text.match(emailRe);
    const phoneMatch = text.match(phoneRe);
    const hasLinkedIn = /linkedin\.com|لينكد\s*إن|linkedin/i.test(text);
    const hasPortfolio = /github\.com|behance\.net|dribbble\.com|portfolio|gitlab\.com/i.test(text);
    const textIntegrity = inspectArabicTextIntegrity(rawText);
    if (textIntegrity) {
      addFinding({
        severity: 'critical',
        category: 'قابلية القراءة والتنسيق',
        location: 'استخراج النص العربي',
        title: textIntegrity.title,
        detail: textIntegrity.desc,
        fix: 'لأفضل توافق مع أنظمة الـ ATS في مصر، احفظ الـ CV من Word أو Google Docs بصيغة PDF نصي أو DOCX.',
        impactPts: 8,
      });
    }

    const hasLocation = EGYPT_LOCATION_RE.test(text);

    if (emailMatch) {
      const emailLine = findLineMatching(emailRe);
      const localPart = emailMatch[0].split('@')[0].toLowerCase();
      const isUnprofessional = /(cool|cute|love|lover|king|queen|prince|princess|hacker|dark|boy|girl|hero|boss|\d{4,}|_99|_00)/i.test(localPart);
      if (isUnprofessional) {
        contactScore += 3;
        addFinding({
          severity: 'warning',
          category: 'بيانات التواصل',
          location: emailLine ? `${emailLine.section} — السطر ${emailLine.num}` : 'أعلى السيرة (Header)',
          title: 'البريد الإلكتروني يبدو غير احترافي',
          detail: 'وجود ألقاب أو أرقام عشوائية في الإيميل يعطي انطباعاً غير رسمي لمدير التوظيف.',
          quote: emailMatch[0],
          fix: 'أنشئ إيميلاً بسيطاً باسمك الحقيقي مثل: first.last@gmail.com',
          impactPts: 2,
        });
      } else {
        contactScore += 7;
        addFinding({
          severity: 'pass',
          category: 'بيانات التواصل',
          location: emailLine ? `${emailLine.section} — السطر ${emailLine.num}` : 'أعلى السيرة',
          title: 'البريد الإلكتروني موجود واحترافي',
          detail: `تم اكتشاف البريد الإلكتروني بنجاح وقراءته بوضوح: ${emailMatch[0]}`,
        });
      }
    } else {
      addFinding({
        severity: 'critical',
        category: 'بيانات التواصل',
        location: 'أعلى السيرة (Header)',
        title: 'لا يوجد بريد إلكتروني مقروء',
        detail: 'أنظمة الـ ATS تبحث عن الإيميل أولاً للتواصل معك. غيابه أو وضعه كصورة يضيع فرصتك.',
        fix: 'أضف إيميلاً رسمياً كنص عادي في أول سطرين أسفل اسمك (مثال: ahmed.ali@gmail.com).',
        impactPts: 7,
      });
    }

    if (phoneMatch) {
      const phoneLine = findLineMatching(phoneRe);
      contactScore += 7;
      addFinding({
        severity: 'pass',
        category: 'بيانات التواصل',
        location: phoneLine ? `${phoneLine.section} — السطر ${phoneLine.num}` : 'أعلى السيرة',
        title: 'رقم الهاتف موجود ويمكن قراءته',
        detail: `تم التعرف على رقم الهاتف كنص واضح: ${phoneMatch[0].trim()}`,
      });
    } else {
      addFinding({
        severity: 'critical',
        category: 'بيانات التواصل',
        location: 'أعلى السيرة (Header)',
        title: 'رقم الهاتف غير مكتشف كنص',
        detail: 'إما إن الرقم ناقص أو مكتوب داخل أيقونة/صورة لا يستطيع نظام الـ ATS قراءتها.',
        fix: 'اكتب رقم الموبايل مباشرة كنص في أول السيرة (مثال: 010xxxxxxxx أو +20 10xxxxxxxx).',
        impactPts: 7,
      });
    }

    // LinkedIn and portfolio are useful extras, not mandatory ATS requirements.
    if (hasLinkedIn) {
      addFinding({
        severity: 'pass',
        category: 'بيانات التواصل',
        location: 'أعلى السيرة (Header)',
        title: 'حساب LinkedIn مضاف',
        detail: 'إضافة رابط مهني مفيد لتسهيل الاطلاع على ملفك، لكنه ليس شرطاً عاماً لاجتياز ATS.',
      });
    } else {
      addFinding({
        severity: 'pass',
        category: 'بيانات التواصل',
        location: 'أعلى السيرة (Header)',
        title: 'LinkedIn غير مضاف — لا توجد مشكلة أساسية',
        detail: 'إضافة LinkedIn اختيارية وتعتمد على طبيعة الوظيفة والسوق المستهدف؛ لذلك لا تخصم نقاطاً من تقييمك.',
      });
    }

    if (hasPortfolio) {
      addFinding({
        severity: 'pass',
        category: 'بيانات التواصل',
        location: 'أعلى السيرة (Header)',
        title: 'رابط أعمال أو ملف مهني مضاف',
        detail: 'الرابط مفيد خصوصاً للوظائف التقنية والإبداعية، وتختلف أهميته حسب التخصص.',
      });
    }

    if (hasLocation) {
      contactScore += 1;
      addFinding({
        severity: 'pass',
        category: 'بيانات التواصل',
        location: 'أعلى السيرة (Header)',
        title: 'الموقع الجغرافي مذكور',
        detail: 'ذكر المدينة والدولة يساعد عند وجود متطلبات موقع أو حضور إلى مقر العمل.',
      });
    } else {
      addFinding({
        severity: 'warning',
        category: 'بيانات التواصل',
        location: 'أعلى السيرة (Header)',
        title: 'الموقع الجغرافي غير مذكور',
        detail: 'ذكر المدينة والدولة قد يفيد في الوظائف التي تتطلب الحضور أو التواجد في نطاق جغرافي محدد، لكنه ليس مطلوباً في كل الوظائف.',
        fix: 'يمكنك إضافة المدينة والدولة إذا كانت ذات صلة بالوظيفة (مثال: الإسكندرية، مصر).',
        impactPts: 1,
      });
    }
    contactScore = Math.min(15, contactScore);

    // --- 2. Essential Sections (18 pts) ---
    let sectionsScore = 0;
    const sectionChecks = [
      { label: 'الملخص المهني / النبذة', re: /\b(summary|objective|profile|about me|career summary)\b|نبذة|ملخص|الهدف الوظيفي|عني/i, pts: 4, critical: false, fix: 'أضف 2–3 سطور في بداية السيرة توضح مسماك، عدد سنوات خبرتك (أو كونك حديث التخرج)، وأهم تخصص أو إنجاز.' },
      { label: 'الخبرات العملية', re: /\b(experience|work history|employment|career history|internships?|fresh grad|graduation project|student activit|iti|nti|depi|alx)\b|الخبرة|الخبرات|العملية|التاريخ الوظيفي|التدريب العملي|تدريب صيفي|مشروع التخرج|مشروع تخرج|أنشطة طلابية|حديث التخرج/i, pts: 5, critical: true, fix: 'استخدم عنواناً واضحاً مثل "Work Experience" أو "الخبرات العملية". ولو حديث التخرج أضف التدريبات الصيفية ومشروع التخرج والأنشطة الطلابية أو منح ITI/NTI/DEPI.' },
      { label: 'التعليم والمؤهل الدراسي', re: /\b(education|academic|university|faculty|bachelor|b\.sc|m\.sc|degree|graduat|auc|guc|bue|aast|must|miu|msa|zewail|ejust)\b|التعليم|المؤهل|الجامعة|جامعة|كلية|بكالوريوس|ليسانس|معهد عالي|معهد|دبلوم|تقدير/i, pts: 4, critical: true, fix: 'أضف قسم "Education" أو "التعليم" فيه: الدرجة، الكلية/الجامعة، سنة التخرج، والتقدير (لو جيد جداً أو امتياز).' },
      { label: 'المهارات', re: /\b(skills|technical skills|core competencies|expertise|proficiencies)\b|المهارات|الكفاءات|المهارات التقنية/i, pts: 5, critical: true, fix: 'أضف قسم "Skills" أو "المهارات" وضع فيه الأدوات والمهارات المرتبطة بوظيفتك مفصولة بوضوح.' },
    ];

    const missingSections = [];
    for (const sec of sectionChecks) {
      if (sec.re.test(text)) {
        sectionsScore += sec.pts;
      } else {
        missingSections.push(sec.label);
        addFinding({
          severity: sec.critical ? 'critical' : 'warning',
          category: 'الأقسام الأساسية',
          location: 'هيكل السيرة الذاتية',
          title: `قسم "${sec.label}" مفقود أو عنوانه غير قياسي`,
          detail: 'تعتمد أنظمة الفرز الآلي على عناوين أقسام معروفة لفهم محتوى ملفك. إذا كان عنوانك مبتكراً زيادة قد يتجاهل النظام القسم بالكامل.',
          fix: sec.fix,
          impactPts: sec.pts,
        });
      }
    }
    if (missingSections.length === 0) {
      addFinding({
        severity: 'pass',
        category: 'الأقسام الأساسية',
        location: 'هيكل السيرة الذاتية',
        title: 'جميع الأقسام القياسية مكتملة وواضحة',
        detail: 'تم التعرف على: النبذة المهنية، الخبرات، التعليم، والمهارات بعناوين يفهمها الـ ATS.',
      });
    }
    if (/\b(certifications?|certificates?|courses?|projects?|languages?|iti|nti|depi|alx)\b|شهادات|دورات|كورسات|مشاريع|اللغات|منحة|مبادرة/i.test(text)) {
      addFinding({
        severity: 'pass',
        category: 'الأقسام الأساسية',
        location: 'أقسام إضافية',
        title: 'توجد أقسام أو مبادرات معززة (شهادات / مشاريع / منح)',
        detail: 'وجود الشهادات، المشاريع، أو منح مثل ITI/NTI/DEPI يرفع قوة ملفك في السوق المصري.',
      });
    }

    // Egyptian market privacy check: National ID (14 digits) / Religion
    const natIdMatch = text.match(/\b[23]\d{13}\b/);
    if (natIdMatch) {
      const natLine = findLineMatching(/\b[23]\d{13}\b/);
      addFinding({
        severity: 'critical',
        category: 'بيانات التواصل',
        location: natLine ? `${natLine.section} — السطر ${natLine.num}` : 'البيانات الشخصية',
        title: 'خطر خصوصية: الرقم القومي مكتوب داخل الـ CV!',
        detail: 'إرسال رقمك القومي (14 رقم) في السيرة الذاتية خطر أمني وغير مطلوب إطلاقاً في مرحلة التقديم — الشركات تطلبه فقط في مسوغات التعيين بعد القبول.',
        quote: `${natIdMatch[0].slice(0, 4)}**********`,
        fix: 'احذف الرقم القومي فوراً من السيرة الذاتية للحفاظ على أمان بياناتك.',
        impactPts: 4,
      });
    }
    const religionLine = findLineMatching(/\b(religion\s*:|muslim|christian)\b|الديانة\s*:|مسلم|مسيحي/i);
    if (religionLine) {
      addFinding({
        severity: 'warning',
        category: 'بيانات التواصل',
        location: `${religionLine.section} — السطر ${religionLine.num}`,
        title: 'الديانة أو بيانات شخصية حساسة غير مطلوبة في الـ CV',
        detail: 'الشركات الاحترافية والملتي ناشونال في مصر لا تطلب الديانة أو الحالة الاجتماعية في الـ CV وقد تستبعد الملفات التي تكثر فيها بيانات شخصية غير مهنية.',
        quote: truncate(religionLine.text, 70),
        fix: 'احذف الديانة واكتفِ بـ: الاسم، المدينة، الموبايل، الإيميل، وLinkedIn (والموقف من التجنيد للشباب عند الحاجة).',
        impactPts: 1,
      });
    }
    // Gentle Egyptian military status tip (pass if present, soft info only if absent)
    if (/تجنيد|الخدمة العسكرية|إعفاء|معاف|مؤجل|أدى الخدمة|military|exempted|postponed|completed service/i.test(text)) {
      addFinding({
        severity: 'pass',
        category: 'الأقسام الأساسية',
        location: 'معلومات السوق المصري',
        title: 'الموقف من التجنيد مذكور بوضوح',
        detail: 'معلومة مفيدة ومطلوبة غالباً لدى الشركات المصرية عند التقديم للذكور.',
      });
    }
    sectionsScore = Math.min(18, sectionsScore);

    // --- 3. Readability & Formatting (18 pts) ---
    let formatScore = 0;
    if (wordCount < 45) {
      addFinding({
        severity: 'critical',
        category: 'قابلية القراءة والتنسيق',
        location: 'الملف بالكامل',
        title: 'النص المستخرج ضعيف جداً (احتمال يكون الملف مصمم كصورة!)',
        detail: `استُخرجت ${wordCount} كلمة فقط. التصميمات المعتمدة على الصور في Canva أو Photoshop غالباً تفشل في الـ ATS.`,
        fix: 'أعد بناء السيرة الذاتية في Word أو Google Docs أو قالب ATS نصي أحادي العمود وصدّرها PDF نصي.',
        impactPts: 9,
      });
    } else if (wordCount < 180) {
      formatScore += 4;
      addFinding({
        severity: 'warning',
        category: 'قابلية القراءة والتنسيق',
        location: 'حجم المحتوى',
        title: `المحتوى مختصر أكثر من اللازم (${wordCount} كلمة)`,
        detail: 'النص القليل يقلل فرص تطابق الكلمات المفتاحية ولا يشرح خبراتك بما يكفي.',
        fix: 'يفضل أن يكون المحتوى بين 300 و900 كلمة عبر إضافة نقاط إنجازات وتفاصيل المهارات.',
        impactPts: 4,
      });
    } else if (wordCount <= 1050) {
      formatScore += 7;
      addFinding({
        severity: 'pass',
        category: 'قابلية القراءة والتنسيق',
        location: 'حجم المحتوى',
        title: `طول السيرة مثالي (${wordCount} كلمة)`,
        detail: 'حجم متوازن ومناسب للقراءة السريعة من الـ ATS ومن مسؤول التوظيف.',
      });
    } else {
      formatScore += 5;
      addFinding({
        severity: 'warning',
        category: 'قابلية القراءة والتنسيق',
        location: 'حجم المحتوى',
        title: `السيرة طويلة نسبياً (${wordCount} كلمة)`,
        detail: 'كثرة التفاصيل غير المرتبطة بالوظيفة تشتت مدير التوظيف وتضعف التركيز.',
        fix: 'اختصر النقاط المتكررة وحافظ على صفحة واحدة لحديثي التخرج أو صفحتين كحد أقصى.',
        impactPts: 2,
      });
    }

    // PDF Multi-column / Table layout warning!
    if (multiColumnPages > 0) {
      addFinding({
        severity: 'warning',
        category: 'قابلية القراءة والتنسيق',
        location: `تنسيق الـ PDF (${multiColumnPages} صفحة)`,
        title: 'تم رصد تنسيق أعمدة متعددة (2 Columns / جداول)',
        detail: 'بعض أنظمة الـ ATS القديمة تقرأ الأعمدة بالعرض مما يخلط بين نصوص الخبرات والمهارات.',
        fix: 'الأكثر أماناً دائماً هو التصميم بعمود واحد (Single-Column) من أعلى لأسفل بدون جداول معقدة.',
        impactPts: 3,
      });
    } else {
      formatScore += 3;
    }

    // Weird symbols / emojis
    const weirdLine = nonEmptyLines.find((l) => /[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u25A0-\u25FF\uE000-\uF8FF]/u.test(l.text));
    const weirdCount = (text.match(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u25A0-\u25FF\uE000-\uF8FF]/gu) || []).length;
    if (weirdCount > 4) {
      formatScore += 1;
      addFinding({
        severity: 'warning',
        category: 'قابلية القراءة والتنسيق',
        location: weirdLine ? `${weirdLine.section} — السطر ${weirdLine.num}` : 'داخل النص',
        title: `تم رصد رموز أو إيموجي كثيرة (${weirdCount})`,
        detail: 'الأيقونات الزخرفية قد تتحول إلى مربعات أو رموز خاطئة داخل بعض أنظمة الـ ATS.',
        quote: weirdLine ? truncate(weirdLine.text, 80) : '',
        fix: 'استبدل الإيموجي والأيقونات بنص عادي وعلامات تعداد نقطي بسيطة (- أو •).',
        impactPts: 2,
      });
    } else {
      formatScore += 3;
    }

    // Dates / Years consistency
    const years = text.match(/\b(19|20)\d{2}\b/g) || [];
    if (years.length >= 2) {
      formatScore += 3;
      addFinding({
        severity: 'pass',
        category: 'قابلية القراءة والتنسيق',
        location: 'التسلسل الزمني',
        title: 'التواريخ والسنوات واضحة',
        detail: 'وجود سنوات واضحة يساعد الـ ATS على حساب إجمالي سنوات الخبرة.',
      });
    } else {
      addFinding({
        severity: 'warning',
        category: 'قابلية القراءة والتنسيق',
        location: 'الخبرات العملية / التعليم',
        title: 'التواريخ والسنوات ناقصة أو غير واضحة',
        detail: 'لن يتمكن نظام الـ ATS من حساب مدة خبرتك بدقة بدون سنوات البداية والنهاية.',
        fix: 'اكتب الفترة بوضوح بجانب كل وظيفة وشهادة (مثال: 03/2022 – Present أو 2022 – حتى الآن).',
        impactPts: 3,
      });
    }

    // Bullet points check
    const hasBullets = /(^|\n)\s*[-•*▪●–—]\s+/m.test(rawText);
    if (hasBullets) {
      formatScore += 2;
    } else {
      addFinding({
        severity: 'warning',
        category: 'قابلية القراءة والتنسيق',
        location: 'قسم الخبرات',
        title: 'لا توجد نقاط تعداد واضحة (Bullet Points)',
        detail: 'الفقرات المتصلة أصعب في القراءة السريعة لمسؤول التوظيف الذي يمنح السيرة 6–10 ثوانٍ فقط.',
        fix: 'حوّل مهام كل وظيفة إلى 3–5 نقاط قصيرة تبدأ برمز (-) أو (•).',
        impactPts: 2,
      });
    }

    if (pageCount && pageCount > 2) {
      formatScore = Math.max(0, formatScore - 2);
      addFinding({
        severity: 'warning',
        category: 'قابلية القراءة والتنسيق',
        location: 'عدد الصفحات',
        title: `عدد الصفحات مرتفع (${pageCount} صفحات)`,
        detail: 'أغلب مسؤولي التوظيف يفضلون سيرة ذاتية مركزة من صفحة أو صفحتين.',
        fix: 'ادمج النقاط المتكررة وقلل المساحات الفارغة للوصول لصفحتين كحد أقصى.',
        impactPts: 2,
      });
    }
    formatScore = Math.min(18, formatScore);

    // --- 4. Impact & Action Verbs (20 pts) ---
    let impactScore = 0;

    // Measurable achievements
    const metricMatches = text.match(/\d+\s*(%|٪|\+|x|k|m|egp|le|l\.e\.|usd|sar|aed|kwd|\$|جنيه|ج\.م|دولار|ريال|درهم|موظف|عميل|مشروع|مليون|ألف|ساعة|يوم|شهر|سنة|صفقة|عقد|فرع|أوردر|اوردر|طلب|مكالمة|تذكرة|مريض|زيارة|تارجت|طالب|users|clients|projects|employees|customers|revenue|sales|leads|bugs|orders|calls|deals|tickets)/gi) || [];
    const totalMetrics = new Set(metricMatches.map((m) => m.toLowerCase().trim())).size;
    const expBulletWithoutMetric = nonEmptyLines.find((l) =>
      (l.section === 'الخبرات العملية' || /^[-•*]\s+/.test(l.text)) &&
      l.text.length >= 22 &&
      !/\d/.test(l.text)
    );

    if (totalMetrics >= 4) {
      impactScore += 9;
      addFinding({
        severity: 'pass',
        category: 'الأفعال والإنجازات',
        location: 'الخبرات العملية',
        title: `إنجازات مدعومة بأرقام ممتازة (${totalMetrics} مؤشرات)`,
        detail: 'الأرقام والنسب ترفع معدل الإقناع وتجذب عين مدير التوظيف فوراً.',
      });
    } else if (totalMetrics >= 1) {
      impactScore += 5;
      addFinding({
        severity: 'warning',
        category: 'الأفعال والإنجازات',
        location: expBulletWithoutMetric ? `${expBulletWithoutMetric.section} — السطر ${expBulletWithoutMetric.num}` : 'الخبرات العملية',
        title: `عدد الأرقام والإنجازات قليل (${totalMetrics} فقط)`,
        detail: 'بعض النقاط تسرد مهاماً بدون قياس للنتيجة أو حجم العمل.',
        quote: expBulletWithoutMetric ? truncate(expBulletWithoutMetric.text) : '',
        fix: 'مثال تطوير: "تحقيق مبيعات شهرية" ← "تحقيق مبيعات بقيمة 250 ألف جنيه وتجاوز التارجت بنسبة 115%"',
        impactPts: 4,
      });
    } else {
      addFinding({
        severity: 'critical',
        category: 'الأفعال والإنجازات',
        location: expBulletWithoutMetric ? `${expBulletWithoutMetric.section} — السطر ${expBulletWithoutMetric.num}` : 'قسم الخبرات العملية',
        title: 'لا توجد أرقام أو نسب لإثبات إنجازاتك',
        detail: 'أكبر فرق بين CV عادي وCV مقبول هو تحويل المهام اليومية إلى نتائج رقمية.',
        quote: expBulletWithoutMetric ? truncate(expBulletWithoutMetric.text) : '',
        fix: 'اسأل نفسك عند كل نقطة: كام عميل؟ كام نسبة زيادة/توفير؟ في قد إيه وقت؟ وأضف الرقم بوضوح.',
        impactPts: 9,
      });
    }

    // Strong action verbs
    const foundVerbs = new Set();
    for (const v of ACTION_VERBS_EN) {
      if (new RegExp(`\\b${v}\\b`, 'i').test(lower)) foundVerbs.add(v);
    }
    for (const v of ACTION_VERBS_AR) {
      if (text.includes(v)) foundVerbs.add(v);
    }
    if (foundVerbs.size >= 5) {
      impactScore += 6;
      addFinding({
        severity: 'pass',
        category: 'الأفعال والإنجازات',
        location: 'الخبرات العملية',
        title: `أفعال مهنية قوية ومتنوعة (${foundVerbs.size} أفعال)`,
        detail: 'بداية الجمل بأفعال إنجاز مباشرة ترفع جودة الصياغة بشكل واضح.',
      });
    } else if (foundVerbs.size >= 2) {
      impactScore += 3;
      addFinding({
        severity: 'warning',
        category: 'الأفعال والإنجازات',
        location: 'الخبرات العملية',
        title: `الأفعال القوية محدودة (${foundVerbs.size} فقط)`,
        detail: 'يمكن استبدال الصياغات العادية بأفعال مهنية أقوى.',
        fix: 'استخدم أفعال مثل: طوّرت، أدرت، حققت، خفّضت، أنجزت — أو Built / Led / Increased / Streamlined.',
        impactPts: 3,
      });
    } else {
      impactScore += 1;
      addFinding({
        severity: 'warning',
        category: 'الأفعال والإنجازات',
        location: 'الخبرات العملية',
        title: 'نقص واضح في الأفعال القوية',
        detail: 'تجنب الجمل المبهمة أو الوصفية وابدأ كل نقطة بفعل واضح يعكس دورك.',
        fix: 'ابدأ كل نقطة في الخبرة بفعل ماضٍ قوي يصف إنجازك (مثال: نفّذت، حسّنت، Increased، Delivered).',
        impactPts: 5,
      });
    }

    // Exact weak phrases / clichés WITH line number & quote & replacement!
    let clichéHits = 0;
    for (const p of WEAK_PHRASES) {
      const hitLine = findLineMatching(p.re);
      if (hitLine) {
        clichéHits++;
        if (clichéHits <= 3) {
          addFinding({
            severity: 'warning',
            category: 'الأفعال والإنجازات',
            location: `${hitLine.section} — السطر ${hitLine.num}`,
            title: `عبارة ضعيفة أو مستهلكة: "${p.label}"`,
            detail: 'هذه العبارة متكررة في آلاف السير الذاتية ولا تثبت مهارتك فعلياً.',
            quote: truncate(hitLine.text, 90),
            fix: p.fix,
            impactPts: 1,
          });
        }
      }
    }
    if (clichéHits === 0) impactScore += 3;
    else if (clichéHits === 1) impactScore += 2;

    // Filename hygiene
    if (fileName && fileName !== 'نص ملصوق') {
      const badFile = /^(cv|resume|new|document|doc|untitled|my\s*cv|final|copy)/i.test(fileName) || /\(\d+\)/.test(fileName) || /final.*final/i.test(fileName);
      if (badFile) {
        addFinding({
          severity: 'warning',
          category: 'الأفعال والإنجازات',
          location: 'اسم الملف',
          title: 'اسم الملف غير احترافي',
          detail: 'عندما يصل ملفك لإيميل الشركة، يظهر باسمه مباشرة وقد يضيع وسط عشرات الملفات المسماة "cv.pdf".',
          quote: fileName,
          fix: 'أعد تسمية الملف قبل الإرسال إلى: FirstName-LastName-JobTitle-CV.pdf',
          impactPts: 2,
        });
      } else {
        impactScore += 2;
        addFinding({
          severity: 'pass',
          category: 'الأفعال والإنجازات',
          location: 'اسم الملف',
          title: 'اسم الملف منظم واحترافي',
          detail: `الاسم "${fileName}" واضح ومناسب للإرسال للشركات.`,
        });
      }
    } else {
      impactScore += 2;
    }
    impactScore = Math.min(20, impactScore);

    // --- 5. Language Quality & Consistency (9 pts) ---
    let qualityScore = 9;

    // Repeated adjacent words (e.g., "the the", "في في")
    let dupFound = null;
    for (const line of nonEmptyLines) {
      const m = line.text.match(/\b([a-zA-Z\u0600-\u06FF]{2,})\s+\1\b/i);
      if (m && !/^[0-9]+$/.test(m[1])) {
        dupFound = { line, word: m[1] };
        break;
      }
    }
    if (dupFound) {
      qualityScore -= 2;
      addFinding({
        severity: 'warning',
        category: 'الدقة والتناسق اللغوي',
        location: `${dupFound.line.section} — السطر ${dupFound.line.num}`,
        title: `كلمة مكررة بالخطأ: "${dupFound.word} ${dupFound.word}"`,
        detail: 'الأخطاء المطبعية البسيطة تقلل من انطباع الاهتمام بالتفاصيل أمام مسؤول التوظيف.',
        quote: truncate(dupFound.line.text, 90),
        fix: `احذف التكرار لتصبح "${dupFound.word}" مرة واحدة فقط.`,
        impactPts: 2,
      });
    }

    // Overly long wall-of-text lines (> 240 chars)
    const longLine = nonEmptyLines.find((l) => l.text.length > 260 && l.section !== 'الملخص / النبذة');
    if (longLine) {
      qualityScore -= 2;
      addFinding({
        severity: 'warning',
        category: 'الدقة والتناسق اللغوي',
        location: `${longLine.section} — السطر ${longLine.num}`,
        title: 'فقرة طويلة جداً يصعب مسحها بالعين',
        detail: 'السطور الطويلة المتصلة تجعل القارئ يفوّت أهم مهاراتك وإنجازاتك.',
        quote: truncate(longLine.text, 95),
        fix: 'قسّم هذه الفقرة إلى نقطتين أو ثلاث نقاط قصيرة (كل نقطة لا تزيد عن سطر ونصف).',
        impactPts: 2,
      });
    }

    // Excess first-person pronouns ("i ", " my ", "أنا ")
    const fpLine = nonEmptyLines.find((l) => (l.text.match(/\b(i|my|me)\b/gi) || []).length >= 3 || (l.text.match(/(^|\s)أنا(\s|$)/g) || []).length >= 2);
    if (fpLine) {
      qualityScore -= 2;
      addFinding({
        severity: 'warning',
        category: 'الدقة والتناسق اللغوي',
        location: `${fpLine.section} — السطر ${fpLine.num}`,
        title: 'استخدام ضمائر المتكلم (I / My / أنا) بكثرة',
        detail: 'الأسلوب الاحترافي في السير الذاتية يتجنب ضمير المتكلم ويبدأ بالفعل مباشرة.',
        quote: truncate(fpLine.text, 90),
        fix: 'مثال: بدل "I worked hard to help customers" اكتب "Assisted 50+ customers daily…"',
        impactPts: 2,
      });
    }

    // Lowercase "i " check in English CVs
    const lowerILine = nonEmptyLines.find((l) => /(^|\s)i\s+[a-z]/.test(l.text));
    if (lowerILine) {
      qualityScore -= 1;
      addFinding({
        severity: 'warning',
        category: 'الدقة والتناسق اللغوي',
        location: `${lowerILine.section} — السطر ${lowerILine.num}`,
        title: 'خطأ إنجليزي: كتابة الضمير (i) بحرف صغير',
        detail: 'في اللغة الإنجليزية يجب دائماً كتابة الضمير "I" بحرف كبير — أو الأفضل الاستغناء عنه تماماً في الـ CV.',
        quote: truncate(lowerILine.text, 85),
        fix: 'راجع الجملة وأعد صياغتها لتبدأ بفعل إنجاز قوي بدون "i".',
        impactPts: 1,
      });
    }

    qualityScore = Math.max(0, Math.min(9, qualityScore));
    if (qualityScore === 9) {
      addFinding({
        severity: 'pass',
        category: 'الدقة والتناسق اللغوي',
        location: 'مراجعة النص بالكامل',
        title: 'الصياغة نظيفة ومتناسقة بدون أخطاء تكرار أو فقرات مرهقة',
        detail: 'لم يتم رصد كلمات مكررة أو ضمائر متكلم زائدة أو فقرات ضخمة.',
      });
    }

    // --- 6. Keywords & Job Description Match (20 pts) ---
    let keywordScore = 0;
    let keywordData = null;

    if (jobDescription && jobDescription.trim().length > 18) {
      const jdKeywords = tokenizeKeywords(jobDescription).slice(0, 22);
      const foundKw = [];
      const missingKw = [];
      for (const kw of jdKeywords) {
        const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}([^\\p{L}\\p{N}]|$)`, 'iu');
        if (re.test(text) || lower.includes(kw)) foundKw.push(kw);
        else missingKw.push(kw);
      }
      const matchRatio = jdKeywords.length ? foundKw.length / jdKeywords.length : 0;
      keywordScore = Math.round(matchRatio * 20);
      const matchPercent = Math.round(matchRatio * 100);
      keywordData = { mode: 'jd', matchPercent, found: foundKw, missing: missingKw };

      if (matchPercent >= 65) {
        addFinding({
          severity: 'pass',
          category: 'الكلمات المفتاحية',
          location: 'مطابقة وصف الوظيفة',
          title: `تطابق قوي مع إعلان الوظيفة (${matchPercent}%)`,
          detail: `تم رصد ${foundKw.length} من أصل ${jdKeywords.length} كلمة مفتاحية مهمة من الإعلان.`,
        });
      } else if (matchPercent >= 35) {
        addFinding({
          severity: 'warning',
          category: 'الكلمات المفتاحية',
          location: 'قسم المهارات والخبرات',
          title: `تطابق متوسط مع وصف الوظيفة (${matchPercent}%)`,
          detail: `ينقصك ${missingKw.length} كلمة مفتاحية من الإعلان قد تكون سبباً في ترتيب ملفك أسفل القائمة.`,
          quote: missingKw.slice(0, 6).join(' · '),
          fix: 'أضف المهارات الناقصة (فقط اللي تتقنها فعلاً) داخل قسم المهارات وداخل نقاط الخبرة.',
          impactPts: Math.max(3, 14 - keywordScore),
        });
      } else {
        addFinding({
          severity: 'critical',
          category: 'الكلمات المفتاحية',
          location: 'قسم المهارات والخبرات',
          title: `تطابق ضعيف جداً مع الوظيفة (${matchPercent}%)`,
          detail: 'معظم الكلمات الأساسية المطلوبة في الإعلان غير موجودة داخل الـ CV.',
          quote: missingKw.slice(0, 7).join(' · '),
          fix: 'عدّل المسمى والملخص وقسم المهارات لتضمين الكلمات المفتاحية الموجودة في إعلان الوظيفة بصدق.',
          impactPts: Math.max(6, 16 - keywordScore),
        });
      }
    } else {
      const detectedSkills = [];
      for (const skill of GENERAL_SKILLS) {
        const sLower = skill.toLowerCase();
        const escaped = sLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const isLatin = /^[a-z0-9 .+#-]+$/i.test(sLower);
        const hit = isLatin
          ? new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i').test(lower)
          : text.includes(skill);
        if (hit && !detectedSkills.includes(skill)) detectedSkills.push(skill);
      }

      if (detectedSkills.length >= 6) {
        keywordScore = 17;
        addFinding({
          severity: 'pass',
          category: 'الكلمات المفتاحية',
          location: 'قسم المهارات',
          title: `تنوع قوي في المهارات المرصودة (${detectedSkills.length} مهارة)`,
          detail: 'ولتحصل على دقة مطابقة 100% أضف وصف الوظيفة المستهدفة في الخانة الاختيارية بالأعلى.',
        });
      } else if (detectedSkills.length >= 3) {
        keywordScore = 12;
        addFinding({
          severity: 'warning',
          category: 'الكلمات المفتاحية',
          location: 'قسم المهارات',
          title: `عدد المهارات الواضحة متوسط (${detectedSkills.length})`,
          detail: 'زيادة الأدوات والمهارات المرتبطة بتخصصك يرفع ترتيبك في بحث مسؤولي التوظيف.',
          fix: 'أضف أسماء البرامج والأدوات والمنهجيات التي تعمل بها + الصق إعلان الوظيفة للمقارنة الدقيقة.',
          impactPts: 5,
        });
      } else {
        keywordScore = 5;
        addFinding({
          severity: 'warning',
          category: 'الكلمات المفتاحية',
          location: 'قسم المهارات',
          title: 'كلمات مفتاحية ومهارات مهنية محدودة جداً',
          detail: 'السيرة الحالية تفتقر لمصطلحات التخصص والأدوات الأساسية التي يبحث عنها الـ ATS.',
          fix: 'أنشئ قسماً واضحاً للمهارات وأضف فيه 8–12 مهارة وأداة تخصصية مطلوبة في مجالك.',
          impactPts: 8,
        });
      }

      keywordData = {
        mode: 'general',
        matchPercent: Math.round((keywordScore / 20) * 100),
        found: detectedSkills.slice(0, 16),
        missing: [],
      };
    }

    const totalScore = Math.max(
      0,
      Math.min(100, contactScore + sectionsScore + formatScore + impactScore + qualityScore + keywordScore)
    );

    let tier;
    if (totalScore >= 85) {
      tier = {
        class: 'tier-good',
        badge: 'نتيجة مرتفعة — راجع التفاصيل',
        color: '#0d9488',
        title: 'السيرة الذاتية تحقق نتيجة مرتفعة في الفحوصات الأساسية',
        desc: 'النسخة دي حققت نتيجة مرتفعة وفق الفحوصات المتاحة. راجع الملاحظات، وتذكّر أن أنظمة ATS تختلف من شركة لأخرى ولا تضمن هذه النتيجة اجتياز نظام بعينه.',
        urgent: false,
        referralLabel: 'خطوة إضافية للتميز',
        referralTitle: 'عايز لمسة خبير تخلّي الـ CV يخطف عين مسؤول التوظيف؟',
      };
    } else if (totalScore >= 70) {
      tier = {
        class: 'tier-good',
        badge: 'جيد مع تحسينات مهمة',
        color: '#0f766e',
        title: 'بداية كويسة، لكن في نقط محددة هترفع فرصك كتير',
        desc: 'راجع أماكن الأخطاء الموضحة بالأسفل وأمثلة التصحيح — أو ابعت التقرير لأ. محمود يراجعها معك.',
        urgent: false,
        referralLabel: 'ترشيح لك',
        referralTitle: 'تحب أ. محمود إبراهيم يراجع معاك التحسينات دي؟',
      };
    } else if (totalScore >= 50) {
      tier = {
        class: 'tier-warn',
        badge: 'يحتاج تعديل قبل التقديم',
        color: '#d97706',
        title: 'الـ CV فيه أخطاء واضحة ممكن تقلل فرص قبولك',
        desc: 'قبل ما تبعت النسخة دي للشركات، عالج النقاط الموضّحة بأماكنها تحت أو ابعت التقرير مباشرة لأ. محمود.',
        urgent: true,
        referralLabel: 'ننصحك بالتعديل الآن',
        referralTitle: 'الـ CV محتاج تظبيط عشان يعدي الـ ATS — ابعت التقرير لأ. محمود',
      };
    } else {
      tier = {
        class: 'tier-bad',
        badge: 'يحتاج مراجعة وتحسين',
        color: '#dc2626',
        title: 'السيرة الذاتية تحتاج إلى تحسينات أساسية',
        desc: 'رُصدت مشكلات قد تؤثر في قراءة السيرة أو وضوحها. أصلحها قبل التقديم، مع العلم أن قرار الفرز يعتمد على نظام الشركة ومتطلبات الوظيفة.',
        urgent: true,
        referralLabel: 'مساعدة سريعة موصى بها',
        referralTitle: 'متقلقش! ابعت التقرير المفصل لأ. محمود إبراهيم وهيساعدك تعدله',
      };
    }

    const categories = [
      { label: 'بيانات التواصل', score: contactScore, max: 15, desc: 'الإيميل، الموبايل، LinkedIn، المدينة' },
      { label: 'الأقسام الأساسية', score: sectionsScore, max: 18, desc: 'النبذة، الخبرات، التعليم، المهارات' },
      { label: 'قابلية القراءة والتنسيق', score: formatScore, max: 18, desc: 'استخراج النص، الأعمدة، التواريخ، الطول' },
      { label: 'الأفعال والإنجازات', score: impactScore, max: 20, desc: 'الأرقام، الأفعال القوية، الكليشيهات، اسم الملف' },
      { label: 'الدقة والتناسق اللغوي', score: qualityScore, max: 9, desc: 'التكرار، طول الفقرات، ضمائر المتكلم' },
      { label: 'الكلمات المفتاحية', score: keywordScore, max: 20, desc: jobDescription.trim().length > 18 ? 'المطابقة مع وصف الوظيفة' : 'المهارات المهنية المرصودة' },
    ];

    const rank = { critical: 0, warning: 1, pass: 2 };
    findings.sort((a, b) => rank[a.severity] - rank[b.severity] || b.impactPts - a.impactPts);

    const topActions = findings
      .filter((f) => f.severity !== 'pass')
      .sort((a, b) => (b.severity === 'critical' ? 100 : 0) + b.impactPts - ((a.severity === 'critical' ? 100 : 0) + a.impactPts))
      .slice(0, 3);

    return {
      score: totalScore,
      tier,
      wordCount,
      pageCount,
      textIntegrity,
      isMostlyArabic,
      languageLabel: isMostlyArabic ? 'عربي' : 'إنجليزي',
      fileName: fileName || 'نص ملصوق',
      userName: userName || '',
      targetRole: targetRole || '',
      categories,
      keywordData,
      findings,
      topActions,
      counts: {
        all: findings.length,
        critical: findings.filter((f) => f.severity === 'critical').length,
        warning: findings.filter((f) => f.severity === 'warning').length,
        pass: findings.filter((f) => f.severity === 'pass').length,
      },
    };
  }

  // Consultant-ready WhatsApp report built specifically for Mahmoud Ibrahim
  function buildWhatsAppMessage(report) {
    const lines = [
      `أهلاً ${CONSULTANT_NAME} 👋`,
      'حاولت أفحص الـ CV بتاعي على موقع *مسار CV* وده التقرير الكامل عشان يسهل عليك مراجعته:',
      '',
      '📋 *بيانات الفحص:*',
    ];
    if (report.userName) lines.push(`• الاسم: ${report.userName}`);
    if (report.targetRole) lines.push(`• الوظيفة المستهدفة: ${report.targetRole}`);
    lines.push(`• الملف: ${report.fileName} (${report.wordCount} كلمة · ${report.languageLabel}${report.pageCount ? ` · ${report.pageCount} ص` : ''})`);
    lines.push(`• التقييم النهائي: *${report.score}/100* — ${report.tier.badge}`);

    lines.push('');
    lines.push('📊 *توزيع الدرجات:*');
    for (const c of report.categories) {
      lines.push(`• ${c.label}: ${c.score}/${c.max}`);
    }

    const issues = report.findings.filter((f) => f.severity === 'critical' || f.severity === 'warning').slice(0, 6);
    if (issues.length) {
      lines.push('');
      lines.push('⚠️ *أماكن الأخطاء والملاحظات:*');
      issues.forEach((f, idx) => {
        const icon = f.severity === 'critical' ? '❌' : '🔸';
        lines.push(`${idx + 1}) ${icon} *[${f.location}]* ${f.title}`);
        if (f.quote) lines.push(`   «${truncate(f.quote, 55)}»`);
      });
    }

    if (report.keywordData?.mode === 'jd' && report.keywordData.missing.length) {
      lines.push('');
      lines.push(`🔑 *كلمات ناقصة من الإعلان (${report.keywordData.matchPercent}% تطابق):*`);
      lines.push(report.keywordData.missing.slice(0, 8).join('، '));
    }

    lines.push('');
    lines.push('ممكن تساعدني أعدّل الـ CV وأخليه متوافق مع الـ ATS؟ (هبعتلك الملف هنا في الشات).');

    // Keep message comfortably under WhatsApp URL length limits
    let msg = lines.join('\n');
    if (msg.length > 1650) msg = `${msg.slice(0, 1600)}…\n\n(هبعتلك ملف الـ CV هنا للمراجعة)`;
    return msg;
  }

  function updateWhatsAppHref(message) {
    $('whatsappCta').href = `https://wa.me/${WHATSAPP_INTL}?text=${encodeURIComponent(message)}`;
  }

  function animateScore(target, color) {
    const arc = $('scoreGaugeArc');
    const numEl = $('scoreValue');
    const circumference = 477.52;
    arc.style.stroke = color;
    arc.style.strokeDashoffset = circumference;

    requestAnimationFrame(() => {
      arc.style.strokeDashoffset = circumference - (target / 100) * circumference;
    });

    const start = performance.now();
    const duration = 900;
    const step = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      numEl.textContent = Math.round(eased * target);
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function renderFindings(filter) {
    const list = $('findingsList');
    const items = filter === 'all'
      ? state.lastReport.findings
      : state.lastReport.findings.filter((f) => f.severity === filter);

    if (!items.length) {
      list.innerHTML = `<li class="finding-item pass"><div class="finding-body"><strong>لا توجد عناصر في هذا التصنيف</strong><p>جرّب اختيار تبويب آخر لعرض باقي التفاصيل.</p></div></li>`;
      return;
    }

    const icons = {
      critical: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
      warning: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4M12 17h.01"/><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/></svg>`,
      pass: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7"/></svg>`,
    };

    list.innerHTML = items.map((item) => {
      const ptsTag = item.impactPts > 0 && item.severity !== 'pass'
        ? `<span class="pts-badge ${item.severity === 'warning' ? 'warn' : ''}">تأثير ≈ -${item.impactPts} نقطة</span>`
        : '';
      const quoteBlock = item.quote
        ? `<div class="finding-quote" dir="auto">${escapeHtml(item.quote)}</div>`
        : '';
      const fixBlock = item.fix
        ? `<div class="finding-fix"><strong>الحل المقترح:</strong> ${escapeHtml(item.fix)}</div>`
        : '';

      return `
        <li class="finding-item ${item.severity}">
          <span class="finding-icon" aria-hidden="true">${icons[item.severity]}</span>
          <div class="finding-body">
            <div class="finding-meta-row">
              <span class="loc-badge">📍 ${escapeHtml(item.location)}</span>
              ${ptsTag}
            </div>
            <strong>${escapeHtml(item.title)}</strong>
            <p>${escapeHtml(item.detail)}</p>
            ${quoteBlock}
            ${fixBlock}
            <span class="finding-cat">${escapeHtml(item.category)}</span>
          </div>
        </li>
      `;
    }).join('');
  }

  function renderReport(report) {
    state.lastReport = report;

    // Arabic PDF text integrity banner
    const intBanner = $('textIntegrityBanner');
    const fixBtn = $('fixReversedBtn');
    if (report.textIntegrity) {
      $('integrityTitle').textContent = report.textIntegrity.title;
      $('integrityDesc').textContent = report.textIntegrity.desc;
      fixBtn.classList.toggle('hidden', report.textIntegrity.issue !== 'reversed');
      intBanner.classList.remove('hidden');
    } else {
      intBanner.classList.add('hidden');
    }

    $('analyzedFileLabel').textContent = report.fileName === 'نص ملصوق'
      ? 'تقرير فحص النص الملصوق'
      : `تقرير فحص الملف: ${report.fileName}`;

    const badge = $('tierBadge');
    badge.className = `tier-badge ${report.tier.class}`;
    badge.textContent = report.tier.badge;
    $('verdictTitle').textContent = report.tier.title;
    $('verdictDesc').textContent = report.tier.desc;

    const stats = [
      `الكلمات: ${report.wordCount}`,
      `اللغة: ${report.languageLabel}`,
      `أخطاء مهمة: ${report.counts.critical}`,
      `تحسينات: ${report.counts.warning}`,
      `نقاط قوة: ${report.counts.pass}`,
    ];
    if (report.pageCount) stats.unshift(`الصفحات: ${report.pageCount}`);
    $('quickStats').innerHTML = stats.map((s) => `<span class="stat-chip">${escapeHtml(s)}</span>`).join('');

    // Top-3 action plan
    const planCard = $('actionPlanCard');
    if (report.topActions.length) {
      planCard.classList.remove('hidden');
      $('actionPlanList').innerHTML = report.topActions
        .map((a) => `<li><strong>[${escapeHtml(a.location)}]</strong> ${escapeHtml(a.title)}${a.fix ? ` — ${escapeHtml(a.fix)}` : ''}</li>`)
        .join('');
    } else {
      planCard.classList.add('hidden');
    }

    // Referral card
    const refCard = $('referralCard');
    refCard.classList.toggle('urgent', report.tier.urgent);
    $('referralLabel').textContent = report.tier.referralLabel;
    $('referralTitle').textContent = report.tier.referralTitle;
    const waMsg = buildWhatsAppMessage(report);
    $('waMessageEditor').value = waMsg;
    updateWhatsAppHref(waMsg);

    // Breakdown bars
    $('breakdownGrid').innerHTML = report.categories.map((cat) => {
      const pct = Math.round((cat.score / cat.max) * 100);
      const barClass = pct >= 75 ? 'bar-good' : pct >= 48 ? 'bar-warn' : 'bar-bad';
      return `
        <div class="cat-item">
          <div class="cat-item-head">
            <strong>${escapeHtml(cat.label)}</strong>
            <span>${cat.score} / ${cat.max}</span>
          </div>
          <div class="bar-track"><span class="${barClass}" style="width: 0%" data-width="${pct}%"></span></div>
          <p class="cat-desc">${escapeHtml(cat.desc)}</p>
        </div>
      `;
    }).join('');

    // Keywords panel
    const kwPanel = $('keywordsPanel');
    const kw = report.keywordData;
    if (kw && (kw.found.length || kw.missing.length)) {
      kwPanel.classList.remove('hidden');
      if (kw.mode === 'jd') {
        $('keywordsTitle').textContent = 'مطابقة الكلمات المفتاحية مع وصف الوظيفة';
        $('keywordsMatchBadge').textContent = `تطابق ${kw.matchPercent}%`;
        $('keywordsSubtitle').textContent = 'الكلمات المستخرجة من إعلان الوظيفة مقارنةً بمحتوى سيرتك الذاتية.';
      } else {
        $('keywordsTitle').textContent = 'المهارات والكلمات المفتاحية المكتشفة';
        $('keywordsMatchBadge').textContent = `${kw.found.length} مهارة مرصودة`;
        $('keywordsSubtitle').textContent = 'لم تُضف وصفاً للوظيفة، لذا فحصنا المهارات العامة. أضف إعلان الوظيفة من الأعلى لمقارنة مخصصة.';
      }

      $('foundKeywordsList').innerHTML = kw.found.length
        ? kw.found.map((k) => `<span class="kw-chip kw-found">${escapeHtml(k)}</span>`).join('')
        : `<span class="kw-empty">لم يتم رصد كلمات مطابقة بعد.</span>`;

      const missingCol = $('missingKeywordsList').parentElement;
      if (kw.mode === 'jd') {
        missingCol.classList.remove('hidden');
        $('missingKeywordsList').innerHTML = kw.missing.length
          ? kw.missing.map((k) => `<span class="kw-chip kw-missing">${escapeHtml(k)}</span>`).join('')
          : `<span class="kw-empty">ممتاز! غطيت جميع الكلمات الرئيسية.</span>`;
      } else {
        missingCol.classList.add('hidden');
      }
    } else {
      kwPanel.classList.add('hidden');
    }

    $('countAll').textContent = report.counts.all;
    $('countCritical').textContent = report.counts.critical;
    $('countWarning').textContent = report.counts.warning;
    $('countPass').textContent = report.counts.pass;
    document.querySelectorAll('.f-tab').forEach((t) => {
      const isAll = t.dataset.filter === 'all';
      t.classList.toggle('active', isAll);
      t.setAttribute('aria-selected', String(isAll));
    });
    renderFindings('all');

    const section = $('resultsSection');
    section.classList.remove('hidden');
    animateScore(report.score, report.tier.color);
    requestAnimationFrame(() => {
      document.querySelectorAll('#breakdownGrid .bar-track > span').forEach((bar) => {
        bar.style.width = bar.dataset.width;
      });
    });

    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // Interactive Walkthrough Player (4 animated scenes × 5s = 20s)
  function initWalkthrough() {
    const scenes = [...document.querySelectorAll('.scene')];
    const segs = [...document.querySelectorAll('.pt-seg')];
    const playPauseBtn = $('playPauseBtn');
    const playIcon = $('playIcon');
    const pauseIcon = $('pauseIcon');
    const timerLabel = $('playerTimer');
    if (!scenes.length || !playPauseBtn) return;

    const DURATION_MS = 5000;
    let current = 0;
    let playing = true;
    let elapsed = 0;
    let lastTick = performance.now();

    function renderScene(index, progressPct = 0) {
      current = (index + scenes.length) % scenes.length;
      scenes.forEach((sc, i) => sc.classList.toggle('active', i === current));
      segs.forEach((seg, i) => {
        seg.classList.toggle('active', i === current);
        seg.classList.toggle('done', i < current);
        const bar = seg.querySelector('span');
        if (i === current) bar.style.width = `${Math.min(100, progressPct)}%`;
        else if (i > current) bar.style.width = '0%';
      });
      timerLabel.textContent = `${current + 1} / ${scenes.length}`;
    }

    function setPlaying(next) {
      playing = next;
      playIcon.classList.toggle('hidden', playing);
      pauseIcon.classList.toggle('hidden', !playing);
      if (playing) lastTick = performance.now();
    }

    const TICK_MS = 150;
    function tick() {
      if (!playing || document.hidden) {
        lastTick = performance.now();
        return;
      }
      const now = performance.now();
      elapsed += now - lastTick;
      lastTick = now;
      if (elapsed >= DURATION_MS) {
        elapsed = 0;
        renderScene(current + 1, 0);
      } else {
        const bar = segs[current].querySelector('span');
        bar.style.width = `${(elapsed / DURATION_MS) * 100}%`;
      }
    }

    playPauseBtn.addEventListener('click', () => setPlaying(!playing));
    segs.forEach((seg) => {
      seg.addEventListener('click', () => {
        elapsed = 0;
        renderScene(Number(seg.dataset.goto), 0);
        setPlaying(true);
      });
    });

    const watchBtn = $('watchGuideBtn');
    if (watchBtn) {
      watchBtn.addEventListener('click', () => {
        elapsed = 0;
        renderScene(0, 0);
        setPlaying(true);
        $('walkthrough').scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }

    renderScene(0, 0);
    setPlaying(true);
    setInterval(tick, TICK_MS);
  }

  // Animated scan progression
  async function runScanAnimation(workPromise) {
    const form = $('analyzerForm');
    const scan = $('scanningState');
    const bar = $('scanProgressFill');
    const stepText = $('scanStepText');

    form.classList.add('hidden');
    scan.classList.remove('hidden');
    bar.style.width = '18%';
    stepText.textContent = 'استخراج النص وفحص الأعمدة وقابلية القراءة للـ ATS...';

    const t1 = setTimeout(() => {
      bar.style.width = '52%';
      stepText.textContent = 'تحديد الأقسام والسطور وفحص بيانات التواصل...';
    }, 450);

    const t2 = setTimeout(() => {
      bar.style.width = '84%';
      stepText.textContent = 'تحليل الإنجازات والأخطاء اللغوية ومطابقة الكلمات...';
    }, 920);

    try {
      const [result] = await Promise.all([
        workPromise,
        new Promise((resolve) => setTimeout(resolve, 1350)),
      ]);
      bar.style.width = '100%';
      clearTimeout(t1);
      clearTimeout(t2);
      return result;
    } catch (err) {
      clearTimeout(t1);
      clearTimeout(t2);
      throw err;
    } finally {
      scan.classList.add('hidden');
      form.classList.remove('hidden');
      bar.style.width = '0%';
    }
  }

  function setMode(mode) {
    state.mode = mode;
    $('tabUpload').classList.toggle('active', mode === 'upload');
    $('tabUpload').setAttribute('aria-selected', String(mode === 'upload'));
    $('tabPaste').classList.toggle('active', mode === 'paste');
    $('tabPaste').setAttribute('aria-selected', String(mode === 'paste'));
    $('panelUpload').classList.toggle('hidden', mode !== 'upload');
    $('panelPaste').classList.toggle('hidden', mode !== 'paste');
    hideError();
  }

  function setSelectedFile(file) {
    hideError();
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      showError('حجم الملف أكبر من 10 ميجابايت. يرجى رفع نسخة أخف.');
      return;
    }
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['pdf', 'docx', 'txt', 'md'].includes(ext)) {
      showError('صيغة الملف غير مدعومة. اختر ملف PDF أو DOCX أو TXT.');
      return;
    }
    state.selectedFile = file;
    $('selectedFileExt').textContent = ext.toUpperCase();
    $('selectedFileName').textContent = file.name;
    $('selectedFileSize').textContent = formatBytes(file.size);
    $('selectedFileCard').classList.remove('hidden');

    // Warm only the needed parser silently while user reviews optional fields
    if (ext === 'pdf') ensurePdfJs().catch(() => {});
    else if (ext === 'docx') ensureMammoth().catch(() => {});
  }

  function clearSelectedFile() {
    state.selectedFile = null;
    $('cvFile').value = '';
    $('selectedFileCard').classList.add('hidden');
  }

  async function runSample(key) {
    const sample = SAMPLES[key];
    if (!sample) return;
    trackEvent('sample_tried', `Sample CV: ${key}`);
    hideError();
    $('userName').value = sample.name;
    $('targetRole').value = sample.role;
    $('jobDescInput').value = sample.jd;
    if (sample.jd) {
      $('jdPanel').classList.remove('hidden');
      $('toggleJdBtn').setAttribute('aria-expanded', 'true');
    }
    setMode('paste');
    $('cvTextInput').value = sample.text;
    $('analyzer').scrollIntoView({ behavior: 'smooth', block: 'start' });

    const report = await runScanAnimation(
      Promise.resolve(
        analyzeCV({
          rawText: sample.text,
          fileName: sample.fileName,
          targetRole: sample.role,
          jobDescription: sample.jd,
          userName: sample.name,
          pageCount: 1,
          multiColumnPages: 0,
        })
      )
    );
    renderReport(report);
  }

  // Events
  $('tabUpload').addEventListener('click', () => setMode('upload'));
  $('tabPaste').addEventListener('click', () => setMode('paste'));

  const dropzone = $('dropzone');
  dropzone.addEventListener('click', () => $('cvFile').click());
  dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      $('cvFile').click();
    }
  });
  $('cvFile').addEventListener('change', (e) => {
    if (e.target.files?.[0]) setSelectedFile(e.target.files[0]);
  });

  ['dragenter', 'dragover'].forEach((evt) => {
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.add('drag-over');
    });
  });
  ['dragleave', 'drop'].forEach((evt) => {
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.remove('drag-over');
    });
  });
  dropzone.addEventListener('drop', (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (file) setSelectedFile(file);
  });

  $('removeFileBtn').addEventListener('click', clearSelectedFile);

  $('toggleJdBtn').addEventListener('click', () => {
    const panel = $('jdPanel');
    const isOpen = !panel.classList.toggle('hidden');
    $('toggleJdBtn').setAttribute('aria-expanded', String(isOpen));
  });

  document.querySelectorAll('.sample-link').forEach((btn) => {
    btn.addEventListener('click', () => runSample(btn.dataset.sample));
  });

  $('analyzerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError();

    const userName = $('userName').value.trim();
    const targetRole = $('targetRole').value.trim();
    const jobDescription = $('jobDescInput').value.trim();

    if (state.mode === 'upload' && !state.selectedFile) {
      showError('من فضلك اختر ملف الـ CV أولاً، أو استخدم تبويب "لصق النص مباشرة".');
      return;
    }
    if (state.mode === 'paste' && $('cvTextInput').value.trim().length < 25) {
      showError('من فضلك الصق محتوى السيرة الذاتية (25 حرفاً على الأقل) لبدء التحليل.');
      return;
    }

    try {
      const report = await runScanAnimation(
        (async () => {
          let rawText = '';
          let fileName = 'نص ملصوق';
          let pageCount = null;
          let multiColumnPages = 0;
          if (state.mode === 'upload') {
            fileName = state.selectedFile.name;
            const extracted = await extractTextFromFile(state.selectedFile);
            rawText = extracted.text;
            pageCount = extracted.pageCount;
            multiColumnPages = extracted.multiColumnPages || 0;
            if (!rawText || rawText.replace(/\s/g, '').length < 25) {
              throw new Error('لم نتمكن من استخراج نص كافٍ من الملف. قد يكون PDF عبارة عن صور ممسوحة ضوئياً أو محمياً. جرّب نسخة PDF نصية أو الصق محتوى السيرة مباشرة.');
            }
          } else {
            rawText = $('cvTextInput').value;
          }
          const ctx = { rawText, fileName, targetRole, jobDescription, userName, pageCount, multiColumnPages };
          state.lastInputContext = ctx;
          return analyzeCV(ctx);
        })()
      );
      trackEvent('cv_analyzed', 'CV Analyzed');
      renderReport(report);
    } catch (err) {
      showError(err?.message || 'حدث خطأ أثناء قراءة الملف. جرّب لصق النص مباشرة أو رفع نسخة أخرى.');
    }
  });

  $('fixReversedBtn').addEventListener('click', () => {
    const ctx = state.lastInputContext;
    if (!ctx) return;
    const fixedCtx = { ...ctx, rawText: reverseArabicRuns(ctx.rawText) };
    state.lastInputContext = fixedCtx;
    renderReport(analyzeCV(fixedCtx));
    showToast('تم عكس الحروف العربية وإعادة الفحص');
  });

  $('switchToPasteBtn').addEventListener('click', () => {
    setMode('paste');
    if (state.lastInputContext?.rawText) {
      $('cvTextInput').value = state.lastInputContext.rawText;
    }
    $('analyzer').scrollIntoView({ behavior: 'smooth', block: 'start' });
    $('cvTextInput').focus();
  });

  document.querySelectorAll('.f-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      if (!state.lastReport) return;
      document.querySelectorAll('.f-tab').forEach((t) => {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
      });
      renderFindings(tab.dataset.filter);
    });
  });

  $('toggleWaPreviewBtn').addEventListener('click', () => {
    $('waPreviewBox').classList.toggle('hidden');
  });
  $('waMessageEditor').addEventListener('input', (e) => {
    updateWhatsAppHref(e.target.value);
  });
  $('whatsappCta').addEventListener('click', () => trackEvent('whatsapp_click', 'WhatsApp Report Sent'));
  $('expertDirectWaBtn')?.addEventListener('click', () => trackEvent('whatsapp_direct_click', 'WhatsApp Direct'));

  $('copyPhoneBtn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(WHATSAPP_LOCAL);
      showToast('تم نسخ رقم أ. محمود: ' + WHATSAPP_LOCAL);
    } catch {
      showToast('الرقم: ' + WHATSAPP_LOCAL);
    }
  });

  $('copyReportBtn').addEventListener('click', async () => {
    if (!state.lastReport) return;
    const summary = buildWhatsAppMessage(state.lastReport);
    try {
      await navigator.clipboard.writeText(summary);
      trackEvent('report_copied', 'Report Copied');
      showToast('تم نسخ التقرير الكامل بنجاح');
    } catch {
      showToast('تعذر النسخ التلقائي — افتح معاينة التقرير وانسخه');
    }
  });

  $('resetBtn').addEventListener('click', () => {
    $('resultsSection').classList.add('hidden');
    clearSelectedFile();
    $('analyzer').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // Boot
  initVisitorCounter();
  initWalkthrough();
})();
