(() => {
  'use strict';

  const CONSULTANT_NAME = 'أ. محمود إبراهيم';
  const WHATSAPP_INTL = '201282972300';
  const WHATSAPP_LOCAL = '01282972300';
  const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

  // Configure PDF.js worker if loaded
  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  }

  // DOM helpers
  const $ = (id) => document.getElementById(id);

  const state = {
    mode: 'upload',
    selectedFile: null,
    lastReport: null,
    activeFilter: 'all',
  };

  // Sample CVs for instant interactive testing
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
      jd: '',
      text: `Kareem
cool_boy_99@hotmail.com

i am a hard worker and fast learner team player looking for a good opportunity in any company.

worked on selling products
responsible for answering phone calls
helped customers in the shop
done some excel sheets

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
    // English
    'the','and','for','with','that','this','from','your','will','have','has','are','was','were','been','being',
    'you','our','their','they','them','about','into','over','after','before','more','less','than','then','when',
    'where','what','which','who','how','why','can','could','should','would','may','might','must','also','such',
    'other','some','any','all','each','every','both','between','through','during','using','used','use','work',
    'working','ability','strong','good','excellent','experience','years','year','role','position','job','company',
    'team','looking','seeking','required','requirements','preferred','plus','responsibilities','include','including',
    'knowledge','understanding','skills','skill','familiar','minimum','degree','bachelor','master','related','field',
    'based','per','day','week','month','high','new','well','make','made','very','just','like','need','needs','etc',
    'not','but','its','out','off','via','within','across','under','above','while','since','until','only','very',
    // Arabic
    'في','من','إلى','على','عن','مع','هذا','هذه','ذلك','تلك','التي','الذي','الذين','اللتي','او','أو','ثم','كما',
    'لكن','بل','حتى','منذ','خلال','عند','لدى','لدي','لديه','لديها','أن','إن','كان','كانت','يكون','تكون','تم',
    'قد','لا','لم','لن','ما','هو','هي','هم','نحن','أنا','أنت','بشكل','جميع','كل','بعض','غير','بين','بعد','قبل',
    'حول','ضد','دون','وفق','وفقا','وفقاً','مثل','أي','أية','ذات','خبرة','سنوات','سنة','عام','عمل','وظيفة','مطلوب',
    'شركة','فريق','قدرة','القدرة','إجادة','مهارات','مهارة','مجال','مؤهل','درجة','عالي','جيد','جداً','جدا','ممتاز',
  ]);

  const ACTION_VERBS_EN = [
    'achieved','administered','analyzed','architected','automated','built','collaborated','conducted','coordinated',
    'created','decreased','delivered','designed','developed','directed','drove','engineered','enhanced','established',
    'executed','expanded','generated','grew','implemented','improved','increased','initiated','integrated','launched',
    'led','managed','mentored','negotiated','optimized','orchestrated','organized','oversaw','planned','prepared',
    'produced','reduced','resolved','restructured','revamped','saved','scaled','spearheaded','streamlined','supervised',
    'supported','trained','transformed','upgraded','validated',
  ];

  const ACTION_VERBS_AR = [
    'أدرت','إدارة','طورت','تطوير','صممت','تصميم','نفذت','تنفيذ','حققت','تحقيق','زدت','زيادة','قللت','تقليل',
    'حسنت','تحسين','بنيت','بناء','حللت','تحليل','أطلقت','إطلاق','ساهمت','نظمت','تنظيم','دربت','تدريب',
    'أشرفت','إشراف','أنشأت','إنشاء','قدت','قيادة','خفضت','تخفيض','رفعت','رفع','ابتكرت','عالجت','تابعت',
    'أعددت','إعداد','نسقت','تنسيق','خططت','تخطيط','راجعت','مراجعة','توليت','ساعدت','سلمت','شاركت','فحصت',
  ];

  const WEAK_PHRASES = [
    { re: /\bresponsible for\b/i, label: 'responsible for' },
    { re: /\bworked on\b/i, label: 'worked on' },
    { re: /\bhard\s*worker\b/i, label: 'hard worker' },
    { re: /\bfast\s*learner\b/i, label: 'fast learner' },
    { re: /\bteam\s*player\b/i, label: 'team player' },
    { re: /\bdetail[\s-]*oriented\b/i, label: 'detail-oriented' },
    { re: /\bgo[\s-]*getter\b/i, label: 'go-getter' },
    { re: /\bself[\s-]*starter\b/i, label: 'self-starter' },
    { re: /العمل تحت الضغط/, label: 'العمل تحت الضغط' },
    { re: /باحث عن عمل/, label: 'باحث عن عمل' },
    { re: /مسؤول عن/, label: 'مسؤول عن' },
    { re: /شخص طموح/, label: 'شخص طموح' },
  ];

  const GENERAL_SKILLS = [
    'excel','word','powerpoint','office','sql','python','javascript','typescript','react','node','java','php',
    'html','css','git','figma','photoshop','illustrator','canva','autocad','revit','sap','erp','crm','salesforce',
    'power bi','tableau','seo','sem','google ads','meta ads','social media','content','copywriting','marketing',
    'sales','negotiation','communication','leadership','project management','agile','scrum','jira','customer service',
    'hr','recruitment','payroll','accounting','finance','budgeting','auditing','data analysis','reporting','english',
    'rest api','aws','docker','testing','photoshop','التوظيف','المبيعات','التسويق','المحاسبة','خدمة العملاء',
    'إدارة المشاريع','تحليل البيانات','شؤون العاملين','الرواتب','التواصل','التفاوض','التدريب','قانون العمل',
    'المقابلات','تصميم','برمجة','مراجعة','تقارير','خدمة عملاء','موارد بشرية','التسويق الإلكتروني','مبيعات',
  ];

  // Utility functions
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

  function normalizeText(text) {
    return text
      .replace(/\r/g, '\n')
      .replace(/\u00a0/g, ' ')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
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
      if (t.length < 2) continue;
      if (/^\d+$/.test(t)) continue;
      if (STOP_WORDS.has(t)) continue;
      freq.set(t, (freq.get(t) || 0) + 1);
    }
    return [...freq.entries()]
      .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
      .map(([word]) => word);
  }

  // File parsing (100% client-side)
  async function extractTextFromFile(file) {
    const name = file.name.toLowerCase();

    if (name.endsWith('.txt') || name.endsWith('.md')) {
      return await file.text();
    }

    if (name.endsWith('.pdf')) {
      if (!window.pdfjsLib) {
        throw new Error('تعذر تحميل قارئ ملفات PDF. تأكد من اتصالك بالإنترنت أو جرّب تبويب "لصق النص مباشرة".');
      }
      const buffer = await file.arrayBuffer();
      const pdf = await window.pdfjsLib.getDocument({ data: buffer }).promise;
      const pages = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const strings = content.items.map((item) => item.str);
        pages.push(strings.join(' '));
      }
      return { text: pages.join('\n\n'), pageCount: pdf.numPages };
    }

    if (name.endsWith('.docx')) {
      if (!window.mammoth) {
        throw new Error('تعذر تحميل قارئ ملفات DOCX. تأكد من اتصالك بالإنترنت أو جرّب تبويب "لصق النص مباشرة".');
      }
      const buffer = await file.arrayBuffer();
      const result = await window.mammoth.extractRawText({ arrayBuffer: buffer });
      return { text: result.value || '', pageCount: null };
    }

    throw new Error('صيغة الملف غير مدعومة حالياً. يرجى رفع ملف PDF أو DOCX أو TXT.');
  }

  // Core ATS Analyzer
  function analyzeCV({ rawText, fileName, targetRole, jobDescription, userName, pageCount }) {
    const text = normalizeText(rawText);
    const lower = text.toLowerCase();
    const words = text ? text.split(/\s+/).filter(Boolean) : [];
    const wordCount = words.length;
    const isMostlyArabic = ((text.match(/[\u0600-\u06FF]/g) || []).length > (text.match(/[a-zA-Z]/g) || []).length);

    const findings = [];
    const addFinding = (severity, category, title, detail) => {
      findings.push({ severity, category, title, detail });
    };

    // --- 1. Contact Info (15 pts) ---
    let contactScore = 0;
    const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    const phoneMatch = text.match(/(?:\+?20[\s-]?1[0125][\s-]?\d{4}[\s-]?\d{4}|0?1[0125][\s-]?\d{4}[\s-]?\d{4}|\+?\d{1,3}[\s.-]?\(?\d{2,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,4})/);
    const hasLinkedIn = /linkedin\.com|لينكد\s*إن|linkedin/i.test(text);
    const hasPortfolio = /github\.com|behance\.net|dribbble\.com|portfolio|gitlab\.com/i.test(text);
    const hasLocation = /(cairo|giza|alexandria|egypt|mansoura|tanta|zagazig|riyadh|dubai|jeddah|القاهرة|الجيزة|الإسكندرية|الاسكندرية|مصر|المنصورة|طنطا|الزقازيق|الرياض|دبي|جدة|أكتوبر|المعادي)/i.test(text);

    if (emailMatch) {
      const email = emailMatch[0].toLowerCase();
      const isUnprofessional = /(cool|cute|love|lover|king|queen|prince|princess|hacker|dark|boy|girl|hero|boss|\d{4,}|_99|_00)/i.test(email.split('@')[0]);
      if (isUnprofessional) {
        contactScore += 3;
        addFinding('warning', 'بيانات التواصل', 'البريد الإلكتروني غير احترافي', `وجدنا (${emailMatch[0]}). الأفضل استخدام إيميل رسمي مثل firstname.lastname@gmail.com.`);
      } else {
        contactScore += 5;
        addFinding('pass', 'بيانات التواصل', 'البريد الإلكتروني موجود واحترافي', `تم اكتشاف البريد الإلكتروني بنجاح: ${emailMatch[0]}`);
      }
    } else {
      addFinding('critical', 'بيانات التواصل', 'لا يوجد بريد إلكتروني واضح', 'أنظمة الـ ATS وأقسام التوظيف تعتمد على البريد الإلكتروني للتواصل. أضف بريداً احترافياً في أعلى السيرة.');
    }

    if (phoneMatch) {
      contactScore += 5;
      addFinding('pass', 'بيانات التواصل', 'رقم الهاتف موجود ويمكن قراءته', `تم التعرف على رقم الهاتف بنجاح (${phoneMatch[0].trim()}).`);
    } else {
      addFinding('critical', 'بيانات التواصل', 'رقم الهاتف غير مكتشف', 'تأكد من كتابة رقم الهاتف كنص واضح (وليس داخل صورة أو أيقونة فقط) مع كود الدولة لو بتقدم لشركات دولية.');
    }

    if (hasLinkedIn) {
      contactScore += 3;
      addFinding('pass', 'بيانات التواصل', 'رابط أو حساب LinkedIn موجود', 'وجود حساب LinkedIn يرفع موثوقية ملفك أمام مسؤولي التوظيف.');
    } else {
      addFinding('warning', 'بيانات التواصل', 'لا يوجد رابط LinkedIn', 'يفضل إضافة رابط حسابك على LinkedIn في بيانات التواصل أعلى السيرة الذاتية.');
    }

    if (hasLocation || hasPortfolio) {
      contactScore += 2;
      if (hasPortfolio) {
        addFinding('pass', 'بيانات التواصل', 'رابط أعمال / GitHub مضاف', 'إضافة Portfolio أو GitHub ميزة قوية جداً خصوصاً في المجالات التقنية والإبداعية.');
      }
    } else {
      contactScore += 0;
      addFinding('warning', 'بيانات التواصل', 'يفضل ذكر المدينة / الدولة', 'أضف المدينة والدولة (مثلاً: القاهرة، مصر) لتسهيل الفرز الجغرافي في أنظمة الـ ATS.');
    }
    contactScore = Math.min(15, contactScore);

    // --- 2. Essential Sections (20 pts) ---
    let sectionsScore = 0;
    const sectionChecks = [
      { key: 'summary', label: 'الملخص المهني / النبذة', re: /\b(summary|objective|profile|about me|career summary)\b|نبذة|ملخص|الهدف الوظيفي|عنّي|عني/i, pts: 4, critical: false },
      { key: 'experience', label: 'الخبرات العملية', re: /\b(experience|work history|employment|career history|internships?)\b|الخبرة|الخبرات|العملية|التاريخ الوظيفي|التدريب العملي/i, pts: 6, critical: true },
      { key: 'education', label: 'التعليم والمؤهل الدراسي', re: /\b(education|academic|university|faculty|bachelor|b\.sc|m\.sc|degree|graduat)\b|التعليم|المؤهل|الجامعة|كلية|بكالوريوس|ليسانس|معهد/i, pts: 5, critical: true },
      { key: 'skills', label: 'المهارات', re: /\b(skills|technical skills|core competencies|expertise|proficiencies)\b|المهارات|الكفاءات|المهارات التقنية|المهارات الشخصية/i, pts: 5, critical: true },
    ];

    const missingSections = [];
    for (const sec of sectionChecks) {
      if (sec.re.test(text)) {
        sectionsScore += sec.pts;
      } else {
        missingSections.push(sec.label);
        addFinding(
          sec.critical ? 'critical' : 'warning',
          'الأقسام الأساسية',
          `قسم "${sec.label}" غير واضح أو مفقود`,
          `تستخدم أنظمة ATS عناوين قياسية لاكتشاف الأقسام. أضف عنواناً واضحاً لقسم (${sec.label}).`
        );
      }
    }
    if (missingSections.length === 0) {
      addFinding('pass', 'الأقسام الأساسية', 'جميع الأقسام القياسية مكتملة', 'تم العثور على النبذة، الخبرات، التعليم، والمهارات بعناوين واضحة للـ ATS.');
    }
    if (/\b(certifications?|certificates?|courses?|projects?|languages?)\b|شهادات|دورات|كورسات|مشاريع|اللغات/i.test(text)) {
      addFinding('pass', 'الأقسام الأساسية', 'أقسام إضافية معززة للملف', 'وجود أقسام مثل الشهادات أو المشاريع أو اللغات يقوي تقييمك لدى مسؤولي التوظيف.');
    } else {
      addFinding('warning', 'الأقسام الأساسية', 'يمكن إضافة قسم الشهادات أو المشاريع', 'إضافة قسم للشهادات أو الدورات أو اللغات يمنحك أفضلية إضافية في الفرز.');
    }
    sectionsScore = Math.min(20, sectionsScore);

    // --- 3. Readability & Formatting (20 pts) ---
    let formatScore = 0;

    // Text extractability
    if (wordCount < 45) {
      addFinding(
        'critical',
        'قابلية القراءة والتنسيق',
        'النص المستخرج قليل جداً (احتمال يكون الملف مصمم كصورة!)',
        'تم استخراج أقل من 45 كلمة فقط. إذا كان الـ CV مصمماً على Canva أو Photoshop كصورة مسطحة، فأنظمة الـ ATS لن تستطيع قراءته غالباً. أعد تصميمه كنص قابل للتحديد.'
      );
    } else if (wordCount < 180) {
      formatScore += 4;
      addFinding('warning', 'قابلية القراءة والتنسيق', `محتوى السيرة مختصر جداً (${wordCount} كلمة)`, 'يفضل أن يتراوح المحتوى بين 300 و900 كلمة لشرح خبراتك ومهاراتك وإنجازاتك بوضوح.');
    } else if (wordCount <= 1050) {
      formatScore += 9;
      addFinding('pass', 'قابلية القراءة والتنسيق', `طول السيرة الذاتية مثالي (${wordCount} كلمة)`, 'عدد الكلمات مناسب جداً للقراءة السريعة من الـ ATS ومن مسؤول التوظيف.');
    } else {
      formatScore += 6;
      addFinding('warning', 'قابلية القراءة والتنسيق', `السيرة الذاتية طويلة نسبياً (${wordCount} كلمة)`, 'حاول اختصار النقاط غير الضرورية للتركيز على أهم الإنجازات في صفحة أو صفحتين كحد أقصى.');
    }

    // Weird symbols / icons / emojis
    const weirdMatches = text.match(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u25A0-\u25FF\uE000-\uF8FF]/gu) || [];
    if (weirdMatches.length > 6) {
      formatScore += 1;
      addFinding('warning', 'قابلية القراءة والتنسيق', `يوجد رموز وأيقونات كثيرة (${weirdMatches.length})`, 'الإيموجي والرموز الزخرفية قد تُقرأ كرموز غريبة في أنظمة الـ ATS القديمة. استبدلها بنقاط نصية بسيطة.');
    } else {
      formatScore += 4;
      addFinding('pass', 'قابلية القراءة والتنسيق', 'خالية من الرموز المعقدة', 'النص نظيف وخالٍ من الأيقونات والإيموجي التي تربك برامج الفرز.');
    }

    // Dates / Years consistency
    const years = text.match(/\b(19|20)\d{2}\b/g) || [];
    if (years.length >= 2) {
      formatScore += 4;
      addFinding('pass', 'قابلية القراءة والتنسيق', 'التواريخ والسنوات واضحة', 'وجود تسلسل زمني واضح يساعد الـ ATS في حساب سنوات الخبرة بدقة.');
    } else {
      formatScore += 1;
      addFinding('warning', 'قابلية القراءة والتنسيق', 'التواريخ غير واضحة أو ناقصة', 'أضف سنوات البداية والنهاية لكل وظيفة ولمؤهلك الدراسي (مثال: 2022 - 2025).');
    }

    // Line / bullet structure
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    const hasBullets = /(^|\n)\s*[-•*▪●–—]\s+/m.test(text);
    const avgLineLen = lines.length ? wordCount / lines.length : wordCount;
    if (hasBullets || avgLineLen < 22) {
      formatScore += 3;
    } else {
      formatScore += 1;
      addFinding('warning', 'قابلية القراءة والتنسيق', 'يُفضّل تقسيم المهام لنقاط (Bullet Points)', 'تجنب الفقرات الطويلة المتصلة؛ النقاط القصيرة تسهل قراءة الـ CV بسرعة.');
    }

    if (pageCount && pageCount > 2) {
      formatScore = Math.max(0, formatScore - 2);
      addFinding('warning', 'قابلية القراءة والتنسيق', `عدد الصفحات مرتفع (${pageCount} صفحات)`, 'للموظفين وأصحاب الخبرة أقل من 10 سنوات، يفضل أن يكون الـ CV من صفحة أو صفحتين فقط.');
    }
    formatScore = Math.min(20, formatScore);

    // --- 4. Impact & Content Quality (25 pts) ---
    let impactScore = 0;

    // Numbers / measurable achievements
    const metricMatches = text.match(/\d+\s*(%|٪|\+|x|k|m|egp|usd|\$|جنيه|دولار|موظف|عميل|مشروع|مليون|ألف|ساعة|يوم|شهر|سنة|users|clients|projects|employees|customers|revenue|sales|leads)/gi) || [];
    const plainPercents = text.match(/\d+\s*[%٪]/g) || [];
    const totalMetrics = new Set([...metricMatches, ...plainPercents].map((m) => m.toLowerCase().trim())).size;

    if (totalMetrics >= 4) {
      impactScore += 11;
      addFinding('pass', 'جودة المحتوى والإنجازات', `إنجازات مدعومة بأرقام ممتازة (${totalMetrics} مؤشرات)`, 'استخدام النسب والأرقام يجعل سيرتك الذاتية مقنعة جداً أمام مدير التوظيف.');
    } else if (totalMetrics >= 1) {
      impactScore += 6;
      addFinding('warning', 'جودة المحتوى والإنجازات', `عدد الأرقام والإنجازات قليل (${totalMetrics} فقط)`, 'حاول تحويل المهام اليومية إلى نتائج رقمية (مثال: "زيادة المبيعات بنسبة 20%" أو "إدارة ملفات 150 عميل").');
    } else {
      addFinding('critical', 'جودة المحتوى والإنجازات', 'لا توجد أرقام أو إنجازات قابلة للقياس', 'معظم السير الضعيفة تسرد مهام عامة بدون أرقام. أضف نسب مئوية أو أعداد عملاء أو مشاريع لإثبات تأثيرك.');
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
      impactScore += 9;
      addFinding('pass', 'جودة المحتوى والإنجازات', `أفعال مهنية قوية (${foundVerbs.size} أفعال)`, 'بداية الجمل بأفعال إنجاز قوية يرفع احترافية الوصف الوظيفي.');
    } else if (foundVerbs.size >= 2) {
      impactScore += 5;
      addFinding('warning', 'جودة المحتوى والإنجازات', `يمكن تقوية الأفعال المستخدمة (${foundVerbs.size} أفعال قوية فقط)`, 'استبدل الجمل الوصفية بأفعال إنجاز مباشرة مثل: طوّرت، أدرت، حققت، Managed، Optimized.');
    } else {
      impactScore += 1;
      addFinding('warning', 'جودة المحتوى والإنجازات', 'نقص واضح في الأفعال القوية', 'ابدأ كل نقطة خبرة بفعل قوي يوضح دورك الفعلي بدلاً من الجمل الضعيفة أو المبهمة.');
    }

    // Weak / cliché phrases
    const hitClichés = WEAK_PHRASES.filter((p) => p.re.test(text)).map((p) => p.label);
    if (hitClichés.length === 0) {
      impactScore += 3;
    } else {
      addFinding('warning', 'جودة المحتوى والإنجازات', 'عبارات مستهلكة يُفضّل استبدالها', `تم رصد: (${hitClichés.slice(0, 4).join('، ')}). استبدلها بمواقف أو إنجازات فعلية تثبت المهارة.`);
    }

    // Filename hygiene
    if (fileName && fileName !== 'نص ملصوق') {
      const badFile = /^(cv|resume|new|document|doc|untitled|my\s*cv|final|copy)/i.test(fileName) || /\(\d+\)/.test(fileName) || /final.*final/i.test(fileName);
      if (badFile) {
        addFinding('warning', 'جودة المحتوى والإنجازات', 'اسم الملف غير احترافي', `الاسم الحالي "${fileName}" يبدو عشوائياً. الأفضل تسميته: FirstName-LastName-JobTitle-CV.pdf.`);
      } else {
        impactScore += 2;
        addFinding('pass', 'جودة المحتوى والإنجازات', 'اسم الملف منظم واحترافي', `الاسم "${fileName}" واضح ومناسب للإرسال للشركات.`);
      }
    } else {
      impactScore += 2;
    }
    impactScore = Math.min(25, impactScore);

    // --- 5. Keywords & Job Description Match (20 pts) ---
    let keywordScore = 0;
    let keywordData = null;

    if (jobDescription && jobDescription.trim().length > 20) {
      const jdKeywords = tokenizeKeywords(jobDescription).slice(0, 22);
      const foundKw = [];
      const missingKw = [];
      for (const kw of jdKeywords) {
        const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}([^\\p{L}\\p{N}]|$)`, 'iu');
        if (re.test(text) || lower.includes(kw)) {
          foundKw.push(kw);
        } else {
          missingKw.push(kw);
        }
      }
      const matchRatio = jdKeywords.length ? foundKw.length / jdKeywords.length : 0;
      keywordScore = Math.round(matchRatio * 20);
      const matchPercent = Math.round(matchRatio * 100);

      keywordData = {
        mode: 'jd',
        matchPercent,
        found: foundKw,
        missing: missingKw,
      };

      if (matchPercent >= 65) {
        addFinding('pass', 'الكلمات المفتاحية', `تطابق قوي مع إعلان الوظيفة (${matchPercent}%)`, 'تغطي سيرتك الذاتية أغلب الكلمات المفتاحية الأساسية المطلوبة في الوظيفة.');
      } else if (matchPercent >= 35) {
        addFinding('warning', 'الكلمات المفتاحية', `تطابق متوسط مع الوظيفة (${matchPercent}%)`, 'أضف المهارات الناقصة (إن كنت تتقنها فعلاً) لرفع فرص ظهورك في فرز الـ ATS.');
      } else {
        addFinding('critical', 'الكلمات المفتاحية', `تطابق ضعيف مع وصف الوظيفة (${matchPercent}%)`, 'النسخة الحالية لا تحتوي على كلمات مفتاحية كافية من الإعلان، وقد تُستبعد آلياً قبل أن يراها مسؤول التوظيف.');
      }
    } else {
      // General skill keywords scan
      const detectedSkills = [];
      for (const skill of GENERAL_SKILLS) {
        const sLower = skill.toLowerCase();
        const escaped = sLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const isLatin = /^[a-z0-9 .+#-]+$/i.test(sLower);
        const hit = isLatin
          ? new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i').test(lower)
          : text.includes(skill);
        if (hit && !detectedSkills.includes(skill)) {
          detectedSkills.push(skill);
        }
      }

      if (detectedSkills.length >= 6) {
        keywordScore = 17;
        addFinding('pass', 'الكلمات المفتاحية', `تنوع جيد في المهارات والكلمات المفتاحية (${detectedSkills.length})`, 'تم رصد مجموعة قوية من المهارات العملية. ولتحليل أدق 100% أضف وصف الوظيفة المستهدفة.');
      } else if (detectedSkills.length >= 3) {
        keywordScore = 12;
        addFinding('warning', 'الكلمات المفتاحية', `عدد المهارات الواضحة متوسط (${detectedSkills.length})`, 'أضف المزيد من الأدوات والمهارات التقنية والعملية المرتبطة بمجالك، واستخدم وصف الوظيفة للمقارنة الدقيقة.');
      } else {
        keywordScore = 5;
        addFinding('warning', 'الكلمات المفتاحية', 'كلمات مفتاحية ومهارات محدودة', 'أضف قسماً غنياً بالمهارات التخصصية والأدوات التي تجيدها لكي يطابقك نظام الـ ATS مع الوظائف.');
      }

      keywordData = {
        mode: 'general',
        matchPercent: Math.round((keywordScore / 20) * 100),
        found: detectedSkills.slice(0, 14),
        missing: [],
      };
    }

    const totalScore = Math.max(0, Math.min(100, contactScore + sectionsScore + formatScore + impactScore + keywordScore));

    // Tier classification
    let tier;
    if (totalScore >= 85) {
      tier = {
        class: 'tier-good',
        badge: 'ممتاز وجاهز للـ ATS',
        color: '#0d9488',
        title: 'سيرتك الذاتية قوية جداً ومؤهلة للقبول المبدئي',
        desc: 'النسخة دي منظمة وواضحة جداً وتجتاز معظم معايير الفرز الآلي. تقدر تراجع الملاحظات الصغيرة تحت عشان توصل لأفضل شكل ممكن.',
        urgent: false,
        referralLabel: 'خطوة إضافية للتميز',
        referralTitle: 'عايز لمسة خبير تخلّي الـ CV يخطف عين مسؤول التوظيف؟',
      };
    } else if (totalScore >= 70) {
      tier = {
        class: 'tier-good',
        badge: 'جيد مع تحسينات مهمة',
        color: '#0f766e',
        title: 'بداية كويسة، لكن في نقط هترفع فرصك كتير',
        desc: 'ملفك قابل للقراءة غالباً، لكن تعديل الملاحظات التالية وإضافة إنجازات وكلمات مفتاحية أدق هيفرق معاك جداً في المقابلات.',
        urgent: false,
        referralLabel: 'ترشيح لك',
        referralTitle: 'تحب أ. محمود إبراهيم يراجع معاك التحسينات دي؟',
      };
    } else if (totalScore >= 50) {
      tier = {
        class: 'tier-warn',
        badge: 'يحتاج تعديل قبل التقديم',
        color: '#d97706',
        title: 'الـ CV فيه مشاكل واضحة ممكن تقلل فرص قبولك',
        desc: 'قبل ما تبعت النسخة دي للشركات، ننصحك تعالج الملاحظات المهمة تحت أو تبعتها لأ. محمود يساعدك تظبطها بشكل احترافي.',
        urgent: true,
        referralLabel: 'ننصحك بالتعديل الآن',
        referralTitle: 'الـ CV محتاج تظبيط عشان يعدي الـ ATS — تواصل مع أ. محمود إبراهيم',
      };
    } else {
      tier = {
        class: 'tier-bad',
        badge: 'غير متوافق حالياً مع ATS',
        color: '#dc2626',
        title: 'تنبيه: النسخة الحالية غالباً هتُستبعد من أنظمة الفرز',
        desc: 'في نقاط أساسية ناقصة أو ملف الـ CV غير مقروء بوضوح. الأفضل إعادة ترتيبه بالكامل قبل التقديم على أي وظيفة.',
        urgent: true,
        referralLabel: 'مساعدة سريعة موصى بها',
        referralTitle: 'متقلقش! ابعت الـ CV لأ. محمود إبراهيم وهيساعدك تعدله من البداية',
      };
    }

    const categories = [
      { label: 'بيانات التواصل', score: contactScore, max: 15, desc: 'الإيميل، الموبايل، LinkedIn، المدينة' },
      { label: 'الأقسام الأساسية', score: sectionsScore, max: 20, desc: 'النبذة، الخبرات، التعليم، المهارات' },
      { label: 'قابلية القراءة والتنسيق', score: formatScore, max: 20, desc: 'استخراج النص، الطول، التواريخ، النقاط' },
      { label: 'الأفعال والإنجازات', score: impactScore, max: 25, desc: 'الأرقام، الأفعال القوية، خلو من الكليشيهات' },
      { label: 'الكلمات المفتاحية', score: keywordScore, max: 20, desc: jobDescription.trim().length > 20 ? 'المطابقة مع وصف الوظيفة' : 'المهارات والكلمات المهنية المكتشفة' },
    ];

    // Sort findings: critical -> warning -> pass
    const rank = { critical: 0, warning: 1, pass: 2 };
    findings.sort((a, b) => rank[a.severity] - rank[b.severity]);

    return {
      score: totalScore,
      tier,
      wordCount,
      pageCount,
      isMostlyArabic,
      fileName: fileName || 'نص ملصوق',
      userName: userName || '',
      targetRole: targetRole || '',
      categories,
      keywordData,
      findings,
      counts: {
        all: findings.length,
        critical: findings.filter((f) => f.severity === 'critical').length,
        warning: findings.filter((f) => f.severity === 'warning').length,
        pass: findings.filter((f) => f.severity === 'pass').length,
      },
    };
  }

  function buildWhatsAppMessage(report) {
    const issues = report.findings
      .filter((f) => f.severity === 'critical' || f.severity === 'warning')
      .slice(0, 4)
      .map((f) => `• ${f.title}`)
      .join('\n');

    const lines = [
      `أهلاً ${CONSULTANT_NAME}،`,
      'فحصت الـ CV بتاعي على أداة فحص الـ ATS ودي النتيجة:',
    ];
    if (report.userName) lines.push(`- الاسم: ${report.userName}`);
    if (report.targetRole) lines.push(`- الوظيفة المستهدفة: ${report.targetRole}`);
    if (report.fileName && report.fileName !== 'نص ملصوق') {
      lines.push(`- اسم الملف: ${report.fileName}`);
    }
    lines.push(`- التقييم: ${report.score}/100 (${report.tier.badge})`);
    if (issues) {
      lines.push('- أبرز الملاحظات:');
      lines.push(issues);
    }
    lines.push('');
    lines.push('ممكن تساعدني أعدل الـ CV وأخليه متوافق مع الـ ATS؟ (هبعتلك الملف هنا)');
    return lines.join('\n');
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
      const offset = circumference - (target / 100) * circumference;
      arc.style.strokeDashoffset = offset;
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

    list.innerHTML = items.map((item) => `
      <li class="finding-item ${item.severity}">
        <span class="finding-icon" aria-hidden="true">${icons[item.severity]}</span>
        <div class="finding-body">
          <strong>${escapeHtml(item.title)}</strong>
          <p>${escapeHtml(item.detail)}</p>
          <span class="finding-cat">${escapeHtml(item.category)}</span>
        </div>
      </li>
    `).join('');
  }

  function renderReport(report) {
    state.lastReport = report;
    state.activeFilter = 'all';

    $('analyzedFileLabel').textContent = report.fileName === 'نص ملصوق'
      ? 'تقرير فحص النص الملصوق'
      : `تقرير فحص الملف: ${report.fileName}`;

    // Tier badge & verdict
    const badge = $('tierBadge');
    badge.className = `tier-badge ${report.tier.class}`;
    badge.textContent = report.tier.badge;
    $('verdictTitle').textContent = report.tier.title;
    $('verdictDesc').textContent = report.tier.desc;

    // Quick stats
    const stats = [
      `عدد الكلمات: ${report.wordCount}`,
      `مشاكل مهمة: ${report.counts.critical}`,
      `تحسينات مقترحة: ${report.counts.warning}`,
      `نقاط قوة: ${report.counts.pass}`,
    ];
    if (report.pageCount) stats.unshift(`الصفحات: ${report.pageCount}`);
    $('quickStats').innerHTML = stats.map((s) => `<span class="stat-chip">${escapeHtml(s)}</span>`).join('');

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
        $('keywordsSubtitle').textContent = 'لم تُضف وصفاً للوظيفة، لذا فحصنا المهارات العامة. أضف إعلان الوظيفة من الأعلى لتحصل على مقارنة مخصصة.';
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

    // Counts & tabs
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

    // Reveal results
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

  // Animated scan progression
  async function runScanAnimation(workPromise) {
    const form = $('analyzerForm');
    const scan = $('scanningState');
    const bar = $('scanProgressFill');
    const stepText = $('scanStepText');

    form.classList.add('hidden');
    scan.classList.remove('hidden');
    bar.style.width = '15%';
    stepText.textContent = 'استخراج النص وفحص قابلية القراءة للـ ATS...';

    const t1 = setTimeout(() => {
      bar.style.width = '50%';
      stepText.textContent = 'فحص الأقسام الأساسية وبيانات التواصل...';
    }, 450);

    const t2 = setTimeout(() => {
      bar.style.width = '82%';
      stepText.textContent = 'تحليل الإنجازات ومطابقة الكلمات المفتاحية...';
    }, 900);

    try {
      const [result] = await Promise.all([
        workPromise,
        new Promise((resolve) => setTimeout(resolve, 1300)),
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

  // UI Event Wiring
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
  }

  function clearSelectedFile() {
    state.selectedFile = null;
    $('cvFile').value = '';
    $('selectedFileCard').classList.add('hidden');
  }

  async function runSample(key) {
    const sample = SAMPLES[key];
    if (!sample) return;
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
          pageCount: key === 'weak' ? 1 : 1,
        })
      )
    );
    renderReport(report);
  }

  // Tabs
  $('tabUpload').addEventListener('click', () => setMode('upload'));
  $('tabPaste').addEventListener('click', () => setMode('paste'));

  // Dropzone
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

  // JD Toggle
  $('toggleJdBtn').addEventListener('click', () => {
    const panel = $('jdPanel');
    const isOpen = !panel.classList.toggle('hidden');
    $('toggleJdBtn').setAttribute('aria-expanded', String(isOpen));
  });

  // Samples
  document.querySelectorAll('.sample-link').forEach((btn) => {
    btn.addEventListener('click', () => runSample(btn.dataset.sample));
  });
  $('trySampleBtnHero').addEventListener('click', () => runSample('strong'));

  // Submit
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
          if (state.mode === 'upload') {
            fileName = state.selectedFile.name;
            const extracted = await extractTextFromFile(state.selectedFile);
            if (typeof extracted === 'string') {
              rawText = extracted;
            } else {
              rawText = extracted.text;
              pageCount = extracted.pageCount;
            }
          } else {
            rawText = $('cvTextInput').value;
          }
          return analyzeCV({ rawText, fileName, targetRole, jobDescription, userName, pageCount });
        })()
      );
      renderReport(report);
    } catch (err) {
      showError(err?.message || 'حدث خطأ أثناء قراءة الملف. جرّب لصق النص مباشرة أو رفع نسخة أخرى.');
    }
  });

  // Findings filter tabs
  document.querySelectorAll('.f-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      if (!state.lastReport) return;
      state.activeFilter = tab.dataset.filter;
      document.querySelectorAll('.f-tab').forEach((t) => {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
      });
      renderFindings(state.activeFilter);
    });
  });

  // WhatsApp message live preview / edit
  $('toggleWaPreviewBtn').addEventListener('click', () => {
    $('waPreviewBox').classList.toggle('hidden');
  });
  $('waMessageEditor').addEventListener('input', (e) => {
    updateWhatsAppHref(e.target.value);
  });

  // Copy phone
  $('copyPhoneBtn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(WHATSAPP_LOCAL);
      showToast('تم نسخ رقم أ. محمود: ' + WHATSAPP_LOCAL);
    } catch {
      showToast('الرقم: ' + WHATSAPP_LOCAL);
    }
  });

  // Copy summary report
  $('copyReportBtn').addEventListener('click', async () => {
    if (!state.lastReport) return;
    const summary = buildWhatsAppMessage(state.lastReport).replace(/\n\nممكن تساعدني.*$/, '');
    try {
      await navigator.clipboard.writeText(summary);
      showToast('تم نسخ ملخص التقرير بنجاح');
    } catch {
      showToast('تعذر النسخ التلقائي — يمكنك نسخه من معاينة الرسالة');
    }
  });

  // Reset
  $('resetBtn').addEventListener('click', () => {
    $('resultsSection').classList.add('hidden');
    clearSelectedFile();
    $('analyzer').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
})();
