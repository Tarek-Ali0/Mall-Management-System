'use client';

import React, { useMemo, useState } from 'react';

interface StepItem {
  title: string;
  detail: string;
}

interface ModuleSection {
  id: string;
  code: string;
  category: 'entry' | 'operations' | 'finance' | 'admin';
  categoryLabel: string;
  title: string;
  subtitle: string;
  routeOrAccess: string;
  overview: string;
  steps: StepItem[];
  rulesAndNotes: string[];
  rolesSummary: { role: string; access: string }[];
}

const MODULES: ModuleSection[] = [
  {
    id: 'mall-gate',
    code: '01',
    category: 'entry',
    categoryLabel: 'الدخول والعزل',
    title: 'بوابة كود المول وعزل البيانات (mall_code)',
    subtitle: 'التحقق المسبق من هوية المول وضمان عدم تداخل بيانات المولات على الإنتاج',
    routeOrAccess: 'https://mms.valict.com/ أو الرابط المباشر ?mall=CODE',
    overview:
      'يعتمد نظام MMS على عزل كامل للبيانات لكل مول عبر معرف mall_code في Supabase. عند فتح المنصة تبدأ رحلة المستخدم بتأكيد كود المول قبل عرض أي بيانات تشغيلية أو مالية أو إدارية، مما يضمن فصل السجلات بين المولات المختلفة بدقة.',
    steps: [
      {
        title: 'إدخال أو اختيار كود المول',
        detail:
          'اكتب كود المول المعتمد (مثل MALL-01) في خانة كود المول أو اختره من الأكواد المتاحة في شاشة البداية، ثم اضغط على زر تأكيد المول.',
      },
      {
        title: 'الدخول المباشر عبر معامل الرابط (?mall)',
        detail:
          'يمكن فتح رابط يمرر كود المول مباشرة مثل https://mms.valict.com/?mall=MALL-01 أو https://mms.valict.com/portal?mall=MALL-01 للانتقال الفوري إلى نطاق المول المطلوب.',
      },
      {
        title: 'اختيار جهة الدخول (إدارة المول أو بوابة الوحدات)',
        detail:
          'بعد التحقق من صلاحية كود المول وتزامن اسم المول، اختر جهة الدخول المناسبة: إدارة المول للطاقم الإداري والمحاسبي والتشغيلي، أو بوابة الوحدات للملاك والمستأجرين.',
      },
      {
        title: 'تحديث البيانات أو تبديل المستخدم والخروج',
        detail:
          'من الشريط العلوي داخل النظام يمكنك الضغط على تحديث البيانات لمزامنة أحدث القيم من قاعدة البيانات، أو استخدام تبديل المستخدم / خروج لإنهاء الجلسة الحالية بأمان.',
      },
    ],
    rulesAndNotes: [
      'يتم تصفية جميع الكيانات (الوحدات، الفواتير، المصروفات، بلاغات الصيانة، التنبيهات، الإعدادات، والمستخدمون) حسب mall_code المحدد.',
      'يظهر اسم المول وكود المول بوضوح في الواجهة لتأكيد سياق العمل الحالي للمستخدم.',
      'لا توجد بيانات تجريبية أو وهمية في الإنتاج؛ جميع البيانات تُقرأ وتُحفظ مباشرة في جداول Supabase المرتبطة بكود المول.',
    ],
    rolesSummary: [
      { role: 'مدير المول / موظف الإدارة', access: 'يدخل بعد تأكيد كود المول عبر مسار إدارة المول بحسابه وصلاحياته' },
      { role: 'مالك / مستأجر الوحدة', access: 'يدخل لنطاق نفس mall_code عبر بوابة الوحدات ببيانات الوحدة وكلمة مرور البوابة' },
    ],
  },
  {
    id: 'overview',
    code: '02',
    category: 'operations',
    categoryLabel: 'التشغيل والمتابعة',
    title: 'لوحة التحكم الرئيسية (Overview)',
    subtitle: 'قراءة فورية لمؤشرات الإشغال والتحصيل والصيانة والعقود للمول النشط',
    routeOrAccess: 'لوحة الإدارة → النظرة العامة (Overview)',
    overview:
      'تقدم لوحة التحكم الرئيسية ملخصاً تنفيذياً لحظياً لحالة المول النشط بناءً على البيانات الفعلية المسجلة تحت نفس mall_code، مع مراعاة صلاحيات الحساب المسجل دخوله.',
    steps: [
      {
        title: 'مراجعة بطاقة الوحدات والإشغال',
        detail:
          'توضح نسبة الإشغال الفعلية وعدد الوحدات المسجلة في النظام مقارنة بإجمالي الوحدات المحددة في إعدادات المول وأدواره.',
      },
      {
        title: 'متابعة بطاقة المحصّل في الخزينة',
        detail:
          'تعرض إجمالي المبالغ المحصلة مقابل إجمالي المطالبات وقيمة المبالغ المتبقية؛ وتظهر هذه المؤشرات للحسابات التي تملك صلاحية عرض الحسابات (canViewBilling).',
      },
      {
        title: 'تفقد طلبات الصيانة المفتوحة',
        detail:
          'تُظهر عدد بلاغات الصيانة غير المغلقة التي تتطلب متابعة فنية أو تقييم عقد أو موافقة عميل أو إغلاقاً.',
      },
      {
        title: 'مراقبة العقود والتأجيرات القريبة من الانتهاء',
        detail:
          'تنبه إلى العقود أو التأجيرات للغير التي تقترب من تاريخ الانتهاء أو تحمل حالة تنبيه ليتم تجديدها أو أرشفتها في الوقت المناسب.',
      },
    ],
    rulesAndNotes: [
      'جميع الأرقام والمؤشرات في لوحة التحكم محسوبة ديناميكياً من سجلات المول الحالي فقط.',
      'تُحجب المؤشرات المالية عن الحسابات غير المخولة بصلاحية عرض الحسابات.',
    ],
    rolesSummary: [
      { role: 'الإدارة العليا والتشغيل', access: 'اطلاع شامل على مؤشرات الإشغال والصيانة والتنبيهات والمالية (حسب الصلاحية)' },
      { role: 'الحسابات والمالية', access: 'متابعة التحصيل والمتبقي والمطالبات جنباً إلى جنب مع حالة الوحدات' },
    ],
  },
  {
    id: 'units-contracts',
    code: '03',
    category: 'operations',
    categoryLabel: 'التشغيل والمتابعة',
    title: 'الوحدات والملاك والعقود',
    subtitle: 'إدارة الوحدات، الأدوار، صفة المالك أو المستأجر، التأجير من الباطن، والأرشفة التاريخية',
    routeOrAccess: 'لوحة الإدارة → الوحدات والملاك والعقود',
    overview:
      'يمثل هذا القسم السجل التشغيلي الكامل لوحدات المول، حيث يربط كل وحدة بالدور والقطاع وصفتها التعاقدية (مالك أو مستأجر)، ويدعم تأجير المالك للغير وأرشفة العقود السابقة وتأمين دخول بوابة الوحدات.',
    steps: [
      {
        title: 'إضافة وحدة جديدة واختيار الدور',
        detail:
          'اضغط على وحدة جديدة من الشريط العلوي أو من داخل القسم، واختر الدور ليقوم النظام باقتراح كود الدور تلقائياً ضمن رقم الوحدة.',
      },
      {
        title: 'تحديد الصفة التعاقدية (مستأجر أو مالك)',
        detail:
          'إذا كانت الوحدة مستأجرة، أدخل قيمة الإيجار الشهري وتاريخ نهاية العقد. وإذا كانت مملوكة، حدد بيانات المالك ويمكنك تفعيل خيار المالك يقوم بتأجير الوحدة للغير وإدخال اسم المستأجر من الباطن وقيمة الإيجار وتاريخ الانتهاء.',
      },
      {
        title: 'إدخال بيانات التشغيل وكلمة مرور البوابة',
        detail:
          'سجّل رقم التواصل، كلمة مرور بوابة الوحدات (portalPassword)، القطاع (تجاري أو إداري)، المساحة، ووديعة الصيانة.',
      },
      {
        title: 'تعديل البيانات وأرشفة العقود السابقة',
        detail:
          'عند تحديث بيانات الوحدة أو تغيير المستأجر أو إنهاء عقد، افتح نافذة التعديل وفعّل خيار أرشفة العقد / التشغيل السابق في السجل التاريخي للاحتفاظ بالتسلسل الزمني دون فقدان السجلات.',
      },
      {
        title: 'الفلترة والبحث وحذف الوحدات',
        detail:
          'استخدم الفلاتر السريعة (الكل، ملاك، مستأجرون، مؤجرة للغير، تنبيهات، أو حسب الدور) والبحث برقم الوحدة أو اسم المالك أو المستأجر. ولا يُسمح بحذف وحدة إلا بعد خلوها من المطالبات غير المحصلة أو بلاغات الصيانة المعلقة أو غير المفوترة.',
      },
    ],
    rulesAndNotes: [
      'حذف الوحدة مقيّد بقواعد سلامة البيانات لمنع حذف وحدة عليها مستحقات مالية أو بلاغات صيانة نشطة.',
      'تُحفظ التعاقدات والتشغيلات السابقة في السجل التاريخي عند تفعيل خيار الأرشفة أثناء التعديل.',
    ],
    rolesSummary: [
      { role: 'مسؤول إدارة الوحدات / العقود', access: 'إضافة وتعديل وفلترة وأرشفة الوحدات والعقود وفق صلاحية إدارة الوحدات' },
      { role: 'الإدارة العامة', access: 'متابعة الإشغال والتنبيهات وسجل العقود التاريخي' },
    ],
  },
  {
    id: 'billing-treasury',
    code: '04',
    category: 'finance',
    categoryLabel: 'الحسابات والخزينة',
    title: 'الحسابات والخزينة والسداد الجزئي وسندات الصرف',
    subtitle: 'إصدار المطالبات، التحصيل الكلي والجزئي، طباعة الإيصالات، وإدارة المصروفات',
    routeOrAccess: 'لوحة الإدارة → الحسابات والخزينة',
    overview:
      'يتولى هذا القسم إدارة الدورة المالية للمول تحت mall_code المحدد، بدءاً من إنشاء المطالبات والدفعات الجزئية والكلية وصولاً إلى معاينة وطباعة الإيصالات وتسجيل المصروفات التشغيلية وسندات الصرف.',
    steps: [
      {
        title: 'إضافة مطالبة أو فاتورة لوحدة محددة',
        detail:
          'أنشئ مطالبة جديدة وحدد الوحدة المرتبطة بها، المبلغ الإجمالي، البيان/الوصف، تاريخ الاستحقاق، والحالة الأولية.',
      },
      {
        title: 'تسجيل التحصيل الكلي أو السداد الجزئي',
        detail:
          'عند استلام دفعة على مطالبة، سجّل المبلغ المحصل؛ ليقوم النظام تلقائياً بتحديث حالة المطالبة إلى سداد جزئي أو مدفوع واحتساب المبلغ المسدد والمتبقي بدقة وربط العملية بالخزينة.',
      },
      {
        title: 'معاينة وطباعة المطالبة أو إيصال السداد',
        detail:
          'افتح أي سجل مطالبة أو عملية سداد لمعاينة تفاصيلها وإصدار نسخة جاهزة للطباعة أو الحفظ.',
      },
      {
        title: 'إدارة المصروفات وسندات الصرف',
        detail:
          'سجّل المصروفات التشغيلية للمول، وعدّل بياناتها أو احذف السندات غير المرغوبة بحسب الصلاحيات الممنوحة للمستخدم.',
      },
    ],
    rulesAndNotes: [
      'يعتمد الوصول إلى هذا القسم والعمليات بداخله على صلاحيتي عرض الحسابات (canViewBilling) وإدارة الحسابات (canManageBilling).',
      'يُحتسب المتبقي تلقائياً بعد كل سداد جزئي أو كلي لضمان تطابق رصيد المطالبة مع سجل التحصيل.',
    ],
    rolesSummary: [
      { role: 'المحاسب / أمين الخزينة', access: 'إصدار المطالبات، تسجيل السداد الجزئي والكلي، طباعة الإيصالات، وإدارة المصروفات' },
      { role: 'المدير المالي / الإدارة', access: 'مراجعة التحصيل والمتبقي والرصيد العام وسندات الصرف' },
    ],
  },
  {
    id: 'maintenance',
    code: '05',
    category: 'operations',
    categoryLabel: 'التشغيل والمتابعة',
    title: 'مركز الصيانة والخدمات والموافقات والتكاليف',
    subtitle: 'استقبال البلاغات، تصنيفها داخل أو خارج العقد، اعتماد العميل، وإصدار المطالبات آلياً',
    routeOrAccess: 'لوحة الإدارة → مركز الصيانة والخدمات',
    overview:
      'ينظم مركز الصيانة دورة حياة بلاغات الأعطال والخدمات من لحظة تسجيلها وحتى إغلاقها ومحاسبتها مالياً عند وجود تكلفة خارج العقد أو تكلفة مستحقة.',
    steps: [
      {
        title: 'تسجيل بلاغ صيانة جديد',
        detail:
          'اختر الوحدة، وحدد درجة الأولوية (منخفض، متوسط، عاجل)، والفئة الفنية، واكتب وصفاً واضحاً للعطل أو الخدمة المطلوبة.',
      },
      {
        title: 'تقييم البلاغ (داخل العقد أم خارج العقد)',
        detail:
          'حدّد ما إذا كان البلاغ مشمولاً ضمن العقد (داخل العقد) أم خارجه، وسجّل تكلفة الخدمة (serviceFee) والجهة أو الفني المنفذ.',
      },
      {
        title: 'تسجيل موافقة العميل للبلاغات خارج العقد',
        detail:
          'في الحالات التي تكون خارج العقد وتترتب عليها تكلفة، يتم تسجيل موافقة العميل قبل تنفيذ العمل أو إغلاق البلاغ واعتماد مطالبته.',
      },
      {
        title: 'إغلاق البلاغ وإصدار المطالبة المالية تلقائياً',
        detail:
          'عند إتمام العمل وإغلاق البلاغ، يُحدّث النظام حالة البلاغ إلى مغلق/منفّذ، وإذا كانت هناك تكلفة مستحقة ولم تُصدر لها مطالبة مسبقاً يتم إنشاء مطالبة مالية تلقائياً مرتبطة بالوحدة.',
      },
    ],
    rulesAndNotes: [
      'التفرقة بين داخل العقد وخارج العقد تحكم آلية احتساب التكلفة والموافقة والفوترة.',
      'يمنع النظام تكرار إصدار المطالبة لنفس البلاغ إذا كانت مطالبته قد أُنشئت مسبقاً.',
    ],
    rolesSummary: [
      { role: 'مسؤول الصيانة والتشغيل', access: 'استقبال البلاغات، تحديد الأولوية والفئة، متابعة التنفيذ، وإغلاق البلاغات' },
      { role: 'الإدارة / الحسابات', access: 'مراجعة التكاليف وموافقات العملاء وتدقيق المطالبات الناتجة عن الصيانة' },
    ],
  },
  {
    id: 'announcements',
    code: '06',
    category: 'operations',
    categoryLabel: 'التشغيل والمتابعة',
    title: 'التنبيهات والإعلانات للمستأجرين والملاك',
    subtitle: 'نشر الإشعارات والتنبيهات العاجلة أو الدورية وتوجيهها حسب القطاع',
    routeOrAccess: 'لوحة الإدارة → التنبيهات والإعلانات',
    overview:
      'يتيح هذا القسم لإدارة المول نشر التنبيهات والإعلانات التشغيلية أو الإدارية لتظهر للمستأجرين والملاك ضمن نفس المول وفق الفئة المستهدفة.',
    steps: [
      {
        title: 'إنشاء وإرسال تنبيه جديد',
        detail:
          'اضغط على إرسال تنبيه، ثم أدخل العنوان الواضح، ونص الرسالة أو الإعلان، واختر مستوى الأولوية (عادي أو هام).',
      },
      {
        title: 'تحديد الفئة المستهدفة',
        detail:
          'وجّه التنبيه إلى الفئة المطلوبة داخل المول: جميع المستأجرين، القطاع التجاري، أو القطاع الإداري.',
      },
      {
        title: 'إدارة وحذف التنبيهات القديمة',
        detail:
          'يمكن للمستخدمين الذين يملكون صلاحية إدارة التنبيهات حذف الإشعارات المنتهية أو القديمة عند الحاجة.',
      },
    ],
    rulesAndNotes: [
      'تظهر التنبيهات للمستخدمين والوحدات التابعة لنفس mall_code فقط.',
      'تساعد أولوية التنبيه (عادي / هام) والقطاع المستهدف في إيصال الرسالة للجهة المعنية دون إرباك باقي القطاعات.',
    ],
    rolesSummary: [
      { role: 'إدارة المول / خدمة العملاء', access: 'إرسال التنبيهات وتحديد الفئة والأولوية وحذف القديم حسب الصلاحية' },
      { role: 'المستأجرون والملاك', access: 'الاطلاع على التنبيهات الموجهة لقطاعهم عبر بوابة الوحدات' },
    ],
  },
  {
    id: 'settings-users',
    code: '07',
    category: 'admin',
    categoryLabel: 'الإعدادات والصلاحيات',
    title: 'الإعدادات وإدارة المستخدمين والصلاحيات',
    subtitle: 'تهيئة بيانات المول والأدوار وإدارة حسابات الفريق وصلاحياتهم الدقيقة',
    routeOrAccess: 'لوحة الإدارة → الإعدادات',
    overview:
      'يُعد هذا القسم نقطة الضبط المرجعية للمول النشط؛ فمن خلاله تُضبط هوية المول وهيكل الأدوار، وتُدار حسابات المستخدمين وصلاحياتهم التفصيلية.',
    steps: [
      {
        title: 'تعديل اسم المول وتهيئة الأدوار (floors)',
        detail:
          'حدّث اسم المول، وأضف أو عدّل أدوار المول مع تحديد كود كل دور، نوع النشاط، عدد الوحدات، والملاحظات، ثم اضغط حفظ الإعدادات لمزامنة البيانات وحفظها.',
      },
      {
        title: 'إنشاء حسابات المستخدمين وتحديث كلمات المرور',
        detail:
          'أضف مستخدمين جدداً للمول بكلمات مرور والمسمى الوظيفي (role_title)، أو حدّث كلمات مرور الحسابات الحالية عند الحاجة.',
      },
      {
        title: 'تخصيص مصفوفة الصلاحيات لكل حساب',
        detail:
          'اضبط صلاحيات كل مستخدم بدقة: عرض الحسابات، إدارة الحسابات، إدارة الوحدات، إدارة الصيانة، إدارة التنبيهات، إدارة الإعدادات، الحذف، وإدارة المستخدمين.',
      },
    ],
    rulesAndNotes: [
      'يُشترط توفر صلاحية إدارة الإعدادات (canManageSettings) أو إدارة المستخدمين (canManageUsers) للوصول إلى هذه الوظائف.',
      'أي تعديل على اسم المول أو الأدوار ينعكس على شاشات النظام المرتبطة بنفس mall_code.',
    ],
    rolesSummary: [
      { role: 'مدير النظام / مدير المول', access: 'ضبط إعدادات المول والأدوار وإدارة المستخدمين والصلاحيات' },
      { role: 'الموظفون الآخرون', access: 'يُمنح كل حساب صلاحيات العمل المطابقة لمهامه فقط' },
    ],
  },
  {
    id: 'tenant-portal',
    code: '08',
    category: 'entry',
    categoryLabel: 'الدخول والعزل',
    title: 'بوابة الوحدات للملاك والمستأجرين (/portal)',
    subtitle: 'منصة خدمة ذاتية للوحدات لمتابعة الفواتير وطلبات الصيانة والتنبيهات',
    routeOrAccess: 'بوابة الوحدات (/portal) ضمن نطاق mall_code المحدد',
    overview:
      'توفر بوابة الوحدات تجربة مخصصة للملاك والمستأجرين لمتابعة شؤون وحداتهم بشفافية وسرعة دون الحاجة لمراجعة الإدارة في كل استفسار روتيني.',
    steps: [
      {
        title: 'تسجيل الدخول إلى بوابة الوحدات',
        detail:
          'ادخل بكود المول المعتمد وبيانات/رقم الوحدة وكلمة مرور البوابة الخاصة بالوحدة (portalPassword).',
      },
      {
        title: 'استعراض بيانات الوحدة والمطالبات المالية',
        detail:
          'اطّلع على بيانات الوحدة وحالة العقد أو الملكية، وتابع الفواتير والمطالبات المستحقة والمدفوعة أو المسددة جزئياً والمتبقي عليها.',
      },
      {
        title: 'متابعة بلاغات الصيانة والموافقات والتنبيهات',
        detail:
          'تابع حالة بلاغات الصيانة الخاصة بالوحدة وموافقاتها، واطّلع على التنبيهات والإعلانات الموجهة للوحدة أو لقطاعها.',
      },
    ],
    rulesAndNotes: [
      'تقتصر البيانات المعروضة في بوابة الوحدات على الوحدة المسجلة دخولها وضمن نفس mall_code.',
      'تعتمد صحة الدخول على تطابق كود المول وبيانات الوحدة وكلمة مرور البوابة المحددة في ملف الوحدة.',
    ],
    rolesSummary: [
      { role: 'المستأجر', access: 'متابعة بيانات الإيجار/الوحدة، المطالبات، الصيانة، والتنبيهات الخاصة به' },
      { role: 'المالك', access: 'متابعة الوحدة، والتأجير للغير إن وُجد، والمطالبات، والصيانة، والتنبيهات' },
    ],
  },
];

export default function UserManualPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'entry' | 'operations' | 'finance' | 'admin'>('all');
  const [activeModuleId, setActiveModuleId] = useState<string>(MODULES[0].id);
  const [expandAll, setExpandAll] = useState(true);
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});

  const categories: { id: 'all' | 'entry' | 'operations' | 'finance' | 'admin'; label: string }[] = [
    { id: 'all', label: 'كل الأقسام (8)' },
    { id: 'entry', label: 'الدخول والعزل' },
    { id: 'operations', label: 'التشغيل والمتابعة' },
    { id: 'finance', label: 'الحسابات والخزينة' },
    { id: 'admin', label: 'الإعدادات والصلاحيات' },
  ];

  const filteredModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MODULES.filter((mod) => {
      const matchesCat = selectedCategory === 'all' || mod.category === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;

      const inTitle = mod.title.toLowerCase().includes(q);
      const inSubtitle = mod.subtitle.toLowerCase().includes(q);
      const inOverview = mod.overview.toLowerCase().includes(q);
      const inSteps = mod.steps.some(
        (s) => s.title.toLowerCase().includes(q) || s.detail.toLowerCase().includes(q)
      );
      const inNotes = mod.rulesAndNotes.some((n) => n.toLowerCase().includes(q));
      const inRoles = mod.rolesSummary.some(
        (r) => r.role.toLowerCase().includes(q) || r.access.toLowerCase().includes(q)
      );

      return inTitle || inSubtitle || inOverview || inSteps || inNotes || inRoles;
    });
  }, [searchQuery, selectedCategory]);

  const toggleModuleCollapse = (id: string) => {
    setCollapsedIds((prev) => {
      const currentlyCollapsed = expandAll ? Boolean(prev[id]) : !prev[id];
      return { ...prev, [id]: !currentlyCollapsed ? false : true };
    });
  };

  const isModuleOpen = (id: string) => {
    if (searchQuery.trim()) return true;
    if (expandAll) return !collapsedIds[id];
    return Boolean(collapsedIds[id]);
  };

  const handleSetAllExpanded = (open: boolean) => {
    setExpandAll(open);
    setCollapsedIds({});
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div dir="rtl" className="min-h-screen bg-slate-950 text-slate-100 selection:bg-cyan-500/30 selection:text-cyan-200">
      <style jsx global>{`
        @media print {
          body {
            background: #ffffff !important;
            color: #0f172a !important;
          }
          .no-print {
            display: none !important;
          }
          .print-card {
            background: #ffffff !important;
            color: #0f172a !important;
            border: 1px solid #cbd5e1 !important;
            box-shadow: none !important;
            break-inside: avoid;
            page-break-inside: avoid;
          }
          .print-muted {
            color: #475569 !important;
          }
          .print-badge {
            background: #f1f5f9 !important;
            color: #0f172a !important;
            border: 1px solid #cbd5e1 !important;
          }
        }
      `}</style>

      <header className="border-b border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-3">
              <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-1 text-xs font-medium text-cyan-300 print-badge">
                <span>VALICT • نظام إدارة المولات (MMS)</span>
                <span>•</span>
                <span>دليل التشغيل والبرودكشن المعتمد</span>
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-4xl print-card">
                دليل المستخدم الشامل لنظام إدارة المولات (MMS)
              </h1>
              <p className="max-w-3xl text-sm leading-7 text-slate-300 sm:text-base print-muted">
                شرح تفصيلي ووافي لجميع وحدات التشغيل، عزل البيانات عبر{' '}
                <code className="rounded bg-slate-800 px-1.5 py-0.5 text-xs text-cyan-300 print-badge">mall_code</code>،
                إدارة الوحدات والعقود، الحسابات والخزينة والسداد الجزئي، مركز الصيانة والموافقات، التنبيهات، الإعدادات والصلاحيات، وبوابة الوحدات على{' '}
                <span className="font-semibold text-cyan-300 print-muted">https://mms.valict.com/</span>.
              </p>
            </div>

            <div className="no-print flex flex-wrap items-center gap-2.5">
              <a
                href="https://mms.valict.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-2.5 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
              >
                <span>فتح نظام MMS</span>
                <span aria-hidden="true">↗</span>
              </a>
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400"
              >
                <span>طباعة / حفظ PDF</span>
              </button>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 print-card">
              <div className="text-xs text-slate-400 print-muted">نطاق التشغيل</div>
              <div className="mt-1 text-base font-bold text-white print-card">متعدد المولات (mall_code)</div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 print-card">
              <div className="text-xs text-slate-400 print-muted">الأقسام المشروحة</div>
              <div className="mt-1 text-base font-bold text-cyan-300 print-card">8 محاور تشغيلية كاملة</div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 print-card">
              <div className="text-xs text-slate-400 print-muted">بوابات الوصول</div>
              <div className="mt-1 text-base font-bold text-white print-card">الإدارة + بوابة الوحدات</div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 print-card">
              <div className="text-xs text-slate-400 print-muted">مصدر البيانات</div>
              <div className="mt-1 text-base font-bold text-emerald-300 print-card">Supabase مباشر (بدون وهمي)</div>
            </div>
          </div>
        </div>
      </header>

      <section className="no-print sticky top-0 z-20 border-b border-slate-800/90 bg-slate-950/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-cyan-500 text-slate-950 shadow-sm shadow-cyan-500/30'
                      : 'border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-1 flex-wrap items-center gap-2 lg:max-w-md lg:justify-end">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث في الدليل (مثال: سداد جزئي، أرشفة، صلاحيات، صيانة)..."
              className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2 text-xs text-white placeholder-slate-400 focus:border-cyan-400 focus:outline-none sm:text-sm"
            />
            <button
              type="button"
              onClick={() => handleSetAllExpanded(true)}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white"
            >
              توسيع الكل
            </button>
            <button
              type="button"
              onClick={() => handleSetAllExpanded(false)}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white"
            >
              طي الكل
            </button>
          </div>
        </div>
      </section>

      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8">
        <aside className="no-print lg:col-span-3">
          <div className="sticky top-20 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">فهرس أقسام الدليل</h2>
              <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] text-cyan-300">
                {filteredModules.length} أقسام
              </span>
            </div>
            <nav aria-label="فهرس الدليل" className="space-y-1">
              {filteredModules.map((mod) => {
                const isSelected = activeModuleId === mod.id;
                return (
                  <a
                    key={mod.id}
                    href={`#${mod.id}`}
                    onClick={() => setActiveModuleId(mod.id)}
                    className={`flex items-start gap-2.5 rounded-xl px-3 py-2 text-xs transition ${
                      isSelected
                        ? 'border border-cyan-500/40 bg-cyan-500/15 font-semibold text-cyan-200'
                        : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                    }`}
                  >
                    <span className="mt-0.5 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                      {mod.code}
                    </span>
                    <span className="leading-5">{mod.title}</span>
                  </a>
                );
              })}
            </nav>
          </div>
        </aside>

        <div className="space-y-6 lg:col-span-9">
          {filteredModules.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-10 text-center">
              <p className="text-base font-bold text-white">لا توجد أقسام مطابقة لبحثك الحالي</p>
              <p className="mt-1 text-sm text-slate-400">
                جرّب كلمة بحث أخرى مثل «الوحدات» أو «الخزينة» أو «الصيانة» أو أعد ضبط الفلتر.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="mt-4 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400"
              >
                عرض جميع الأقسام
              </button>
            </div>
          ) : (
            filteredModules.map((mod) => {
              const open = isModuleOpen(mod.id);
              return (
                <article
                  key={mod.id}
                  id={mod.id}
                  onMouseEnter={() => setActiveModuleId(mod.id)}
                  className="scroll-mt-24 rounded-2xl border border-slate-800 bg-slate-900/75 p-6 shadow-sm transition hover:border-slate-700/90 print-card"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-cyan-500/15 px-2.5 py-0.5 font-mono text-xs font-bold text-cyan-300 print-badge">
                          القسم {mod.code}
                        </span>
                        <span className="rounded-lg border border-slate-700 bg-slate-800/90 px-2.5 py-0.5 text-xs text-slate-300 print-badge">
                          {mod.categoryLabel}
                        </span>
                        <span className="text-xs text-slate-400 print-muted">• {mod.routeOrAccess}</span>
                      </div>
                      <h2 className="text-xl font-extrabold text-white print-card">{mod.title}</h2>
                      <p className="text-sm text-slate-300 print-muted">{mod.subtitle}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleModuleCollapse(mod.id)}
                      className="no-print rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-500/40 hover:text-cyan-200"
                    >
                      {open ? 'طي التفاصيل' : 'عرض التفاصيل'}
                    </button>
                  </div>

                  {open && (
                    <div className="mt-5 space-y-6">
                      <div className="rounded-xl border border-slate-800/90 bg-slate-950/60 p-4 print-card">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300 print-muted">
                          نظرة عامة على الوظيفة
                        </h3>
                        <p className="mt-1.5 text-sm leading-7 text-slate-200 print-card">{mod.overview}</p>
                      </div>

                      <div>
                        <h3 className="mb-3 text-sm font-bold text-white print-card">
                          خطوات الاستخدام والعمل في البرودكشن
                        </h3>
                        <div className="space-y-3">
                          {mod.steps.map((step, idx) => (
                            <div
                              key={idx}
                              className="flex items-start gap-3.5 rounded-xl border border-slate-800/80 bg-slate-900 p-3.5 print-card"
                            >
                              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cyan-500/20 text-xs font-extrabold text-cyan-300 print-badge">
                                {idx + 1}
                              </span>
                              <div className="space-y-1">
                                <h4 className="text-sm font-bold text-white print-card">{step.title}</h4>
                                <p className="text-xs leading-6 text-slate-300 sm:text-sm print-muted">{step.detail}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-4 print-card">
                          <h3 className="text-sm font-bold text-amber-300 print-card">
                            قواعد العمل وملاحظات التشغيل
                          </h3>
                          <ul className="mt-2.5 list-disc space-y-2 pr-5 text-xs leading-6 text-slate-200 sm:text-sm print-muted">
                            {mod.rulesAndNotes.map((note, i) => (
                              <li key={i}>{note}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4 print-card">
                          <h3 className="text-sm font-bold text-emerald-300 print-card">
                            الأدوار والصلاحيات المرتبطة
                          </h3>
                          <div className="mt-2.5 space-y-2.5">
                            {mod.rolesSummary.map((r, i) => (
                              <div
                                key={i}
                                className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5 text-xs print-card"
                              >
                                <div className="font-bold text-white print-card">{r.role}</div>
                                <div className="mt-0.5 leading-5 text-slate-300 print-muted">{r.access}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </main>

      <footer className="border-t border-slate-800 bg-slate-950 py-6 text-center text-xs text-slate-400 print-muted">
        <div className="mx-auto max-w-7xl px-4">
          دليل المستخدم المعتمد لنظام إدارة المولات (MMS) — منصة Valict ({' '}
          <a href="https://mms.valict.com/" className="text-cyan-400 underline-offset-2 hover:underline">
            https://mms.valict.com/
          </a>{' '}
          )
        </div>
      </footer>
    </div>
  );
}
