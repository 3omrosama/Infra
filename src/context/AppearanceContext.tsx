import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

const arabicText: Record<string, string> = {
  'Dashboard': 'لوحة المعلومات', 'Infrastructure': 'البنية التحتية', 'ESXi Hosts': 'مضيفات ESXi', 'Virtual Machines': 'الأجهزة الافتراضية',
  'CasaOS': 'كازا أو إس', 'CasaOS / ZimaOS': 'CasaOS / ZimaOS', 'Docker Apps': 'تطبيقات Docker', 'Physical Servers': 'الخوادم الفعلية', 'Storage & SAN': 'التخزين وSAN',
  'Networks & VLAN': 'الشبكات وVLAN', 'Live Telemetry': 'المراقبة المباشرة', 'Alerts': 'التنبيهات', 'System Logs': 'سجلات النظام',
  'Audit Trail': 'سجل التدقيق', 'Access & RBAC': 'المستخدمون والصلاحيات', 'Settings': 'الإعدادات',
  'Refresh': 'تحديث', 'Refresh Data': 'تحديث البيانات', 'Refresh Networks': 'تحديث الشبكات', 'Refresh Storage': 'تحديث التخزين',
  'Actions': 'الإجراءات', 'Status': 'الحالة', 'Name': 'الاسم', 'Type': 'النوع', 'Host': 'المضيف', 'Address': 'العنوان', 'Severity': 'الخطورة',
  'Source Node': 'الجهاز المصدر', 'Triggered': 'وقت الإطلاق', 'Operator': 'المستخدم', 'Email Address': 'البريد الإلكتروني',
  'Assigned Role': 'الدور المحدد', 'Account Status': 'حالة الحساب', 'Last Login': 'آخر تسجيل دخول', 'Add User': 'إضافة مستخدم',
  'Create User': 'إنشاء مستخدم', 'Save Access': 'حفظ الصلاحيات', 'Cancel': 'إلغاء', 'Permissions': 'الصلاحيات', 'Username': 'اسم المستخدم',
  'Initial Password': 'كلمة المرور الأولية', 'ADMIN (Configured admin access)': 'مسؤول (صلاحيات قابلة للتخصيص)',
  'EDITOR (Choose access below)': 'محرر (اختر الصلاحيات أدناه)', 'OPERATOR (Power control & app management)': 'مشغّل (إدارة الأجهزة والتطبيقات)',
  'VIEWER (Read only)': 'مشاهد (قراءة فقط)', 'Use ADMIN defaults': 'استخدام صلاحيات المسؤول الافتراضية',
  'Use EDITOR defaults': 'استخدام صلاحيات المحرر الافتراضية', 'Use OPERATOR defaults': 'استخدام صلاحيات المشغّل الافتراضية',
  'Use VIEWER defaults': 'استخدام صلاحيات المشاهد الافتراضية', 'Dashboard & Monitoring': 'لوحة المعلومات والمراقبة',
  'Operations': 'العمليات', 'Administration': 'الإدارة',
  'Live telemetry': 'بيانات المراقبة المباشرة', 'Infrastructure connections': 'اتصالات البنية التحتية', 'Add and edit connections': 'إضافة الاتصالات وتعديلها',
  'Control VM power': 'التحكم في تشغيل الأجهزة الافتراضية', 'Manage CasaOS apps': 'إدارة تطبيقات CasaOS', 'Manage containers': 'إدارة الحاويات',
  'Acknowledge and resolve alerts': 'تأكيد التنبيهات وحلها', 'Manage alert rules': 'إدارة قواعد التنبيه', 'View users': 'عرض المستخدمين',
  'Create and edit users': 'إنشاء المستخدمين وتعديلهم', 'View settings': 'عرض الإعدادات', 'Change settings': 'تعديل الإعدادات',
  'Search hosts, VMs, containers, alerts, logs...': 'ابحث عن المضيفات والأجهزة الافتراضية والحاويات والتنبيهات والسجلات...',
  'TELEMETRY LIVE': 'المراقبة مباشرة', 'CONNECTING WS': 'جارٍ الاتصال', 'Force telemetry poll': 'تحديث بيانات المراقبة الآن',
  'DEMO MODE (ACTIVE)': 'وضع التجربة (مفعّل)', 'LIVE MODE': 'الوضع الحقيقي', 'Connect Node': 'إضافة جهاز', 'Notifications': 'الإشعارات',
  'unread': 'غير مقروءة', 'Mark all read': 'تحديد الكل كمقروء', 'No notifications or alert events logged': 'لا توجد إشعارات أو تنبيهات مسجلة',
  'Log Out Session': 'تسجيل الخروج', 'Alerts & Incident Response Center': 'التنبيهات ومركز الاستجابة للحوادث',
  'Create Rule': 'إنشاء قاعدة', 'Status:': 'الحالة:', 'Severity:': 'الخطورة:', 'Severity / Incident': 'الخطورة / الحادث',
  'Observed / Threshold': 'القيمة / الحد', 'Rule Name': 'اسم القاعدة', 'Monitored Metric': 'المؤشر المُراقب', 'Threshold': 'الحد',
  'Trigger Severity': 'خطورة التنبيه', 'Create Alert Rule': 'إنشاء قاعدة تنبيه', 'Metric': 'المؤشر', 'CPU Utilization': 'استخدام المعالج',
  'Memory Allocation': 'استخدام الذاكرة', 'Storage Datastore': 'مساحة التخزين', 'Node Reachability': 'إمكانية الوصول للجهاز',
  'CasaOS Edge Gateways': 'بوابات CasaOS الطرفية', 'No CasaOS Servers Connected': 'لا توجد خوادم CasaOS متصلة',
  'VMware ESXi Hypervisors': 'مضيفات VMware ESXi', 'View All Hosted VMs': 'عرض كل الأجهزة الافتراضية',
  'No ESXi Hypervisors Connected': 'لا توجد مضيفات ESXi متصلة', 'Hypervisor Nodes': 'عُقد المحاكاة الافتراضية',
  'Virtual Networking & VLANs': 'الشبكات الافتراضية وVLAN', 'Configured Port Groups & Switches': 'مجموعات المنافذ والمحولات المُعدة',
  'No networks discovered': 'لم يتم اكتشاف شبكات', 'VLAN unreported': 'معلومات VLAN غير متاحة', 'Not reported': 'غير متاح',
  'Storage Pools & SAN Datastores': 'مجموعات التخزين ومخازن SAN', 'Total Raw Capacity': 'السعة الإجمالية',
  'Used Storage Space': 'المساحة المستخدمة', 'Available Free Space': 'المساحة المتاحة', 'No Data': 'لا توجد بيانات',
  'Aggregated across all storage arrays': 'الإجمالي عبر وحدات التخزين', 'Healthy headroom available': 'المساحة المتاحة جيدة',
  'No storage connected': 'لا يوجد تخزين متصل', 'Hypervisor VMFS Datastores': 'مخازن VMFS للمضيفات',
  'Attached Edge Storage & SMART Health': 'التخزين الطرفي المتصل وحالة SMART',
  'Security Audit Trail & Task History': 'سجل التدقيق الأمني وسجل المهام', 'Refresh Audit': 'تحديث سجل التدقيق',
  'Target Resource': 'المورد المستهدف', 'Execution Details & Rationale': 'تفاصيل التنفيذ والسبب', 'Timestamp': 'الوقت',
  'Virtual Machine Fleet': 'مجموعة الأجهزة الافتراضية', 'No Virtual Machines Found': 'لم يتم العثور على أجهزة افتراضية',
  'Power State': 'حالة التشغيل', 'Memory Usage': 'استخدام الذاكرة', 'IP Address': 'عنوان IP', 'Uptime': 'مدة التشغيل',
  'User Administration & RBAC Roles': 'إدارة المستخدمين والأدوار', 'ACTIVE': 'نشط', 'DEACTIVATED': 'معطّل', 'Never': 'لم يسجل الدخول',
  'Permissions:': 'الصلاحيات:', 'Add Infrastructure Operator': 'إضافة مستخدم للبنية التحتية', 'Save Configuration': 'حفظ الإعدادات',
  'Monitoring & Polling Engine': 'المراقبة وجمع البيانات', 'Telemetry Polling Interval (Seconds)': 'فترة جمع البيانات (ثوانٍ)',
  'Audit Log Retention (Days)': 'مدة الاحتفاظ بسجل التدقيق (أيام)', 'Synthetic Demo Simulation Mode': 'وضع المحاكاة التجريبي',
  'Notification Channels & Webhooks': 'قنوات الإشعارات وWebhooks', 'SMTP Email Alerts': 'تنبيهات البريد عبر SMTP',
  'Enable email delivery for alerts': 'تفعيل إرسال التنبيهات بالبريد', 'SMTP Host': 'خادم SMTP', 'SMTP Port': 'منفذ SMTP',
  'Username (optional)': 'اسم المستخدم (اختياري)', 'From Address': 'عنوان المُرسل', 'Alert Recipient': 'مستلم التنبيه',
  'Use implicit TLS (usually port 465; leave off for STARTTLS on 587)': 'استخدم TLS المباشر (عادةً المنفذ 465، أو اتركه مغلقًا للمنفذ 587)',
  'Send test email to': 'إرسال رسالة اختبار إلى', 'Send Test Email': 'إرسال رسالة اختبار', 'Sending...': 'جارٍ الإرسال...',
  'Slack Incident Webhook URL': 'رابط Webhook لحوادث Slack', 'Discord Alerts Webhook URL': 'رابط تنبيهات Discord',
  'Platform Configuration & Integrations': 'إعدادات المنصة والتكاملات', 'Connect Infrastructure Node': 'اتصال بعقدة بنية تحتية',
  'Infrastructure Provider Type': 'نوع مزود البنية التحتية', 'Display Name *': 'الاسم الظاهر *', 'Host / IP / FQDN *': 'المضيف / IP / FQDN *',
  'Protocol': 'البروتوكول', 'Port *': 'المنفذ *', 'Poll Interval (s)': 'فترة التحديث (ث)', 'Authentication Credentials (AES-256-GCM Encrypted)': 'بيانات الدخول (مشفرة)',
  'Password': 'كلمة المرور', 'API Token / Secret Key (Optional)': 'رمز API / المفتاح السري (اختياري)', 'Test Connection': 'اختبار الاتصال',
  'Save & Connect Node': 'حفظ واتصال', 'Update Node Configuration': 'تحديث إعدادات الجهاز', 'Testing Connectivity...': 'جارٍ اختبار الاتصال...',
  'Close': 'إغلاق', 'Apply': 'تطبيق', 'Search': 'بحث', 'Filter': 'تصفية', 'All': 'الكل',
  'Connected': 'متصل', 'Disconnected': 'غير متصل', 'ONLINE': 'متصل', 'OFFLINE': 'غير متصل', 'WARNING': 'تحذير', 'CRITICAL': 'حرج', 'INFO': 'معلومات'
  ,'Loading infrastructure telemetry...': 'جارٍ تحميل بيانات البنية التحتية...', 'Fleet Health Index': 'مؤشر سلامة البنية التحتية',
  'Real-time composite telemetry': 'بيانات مراقبة مباشرة ومتكاملة', 'No live nodes monitored': 'لا توجد أجهزة مباشرة للمراقبة',
  'Infrastructure Nodes': 'أجهزة البنية التحتية', 'Containers & Apps': 'الحاويات والتطبيقات',
  'CasaOS & Docker engine instances': 'خدمات CasaOS وDocker', 'Active Infrastructure Incidents': 'الحوادث النشطة بالبنية التحتية',
  'Cluster CPU Load': 'استخدام معالج المجموعة', 'No Telemetry': 'لا توجد بيانات مراقبة',
  'One sample received. A trend will appear after the next telemetry poll.': 'تم استلام قراءة واحدة. سيظهر المنحنى بعد التحديث التالي.',
  'Waiting for telemetry samples to build a trend.': 'بانتظار قراءات إضافية لعرض المنحنى.',
  'Storage Datastores': 'مخازن البيانات', 'Cluster Workload History': 'سجل أحمال المجموعة',
  'CPU and Memory load timeline': 'تاريخ استخدام المعالج والذاكرة', 'No telemetry recorded': 'لم تُسجل بيانات مراقبة',
  'Connect an infrastructure provider to stream workload history': 'أضف مزود بنية تحتية لعرض سجل الأحمال',
  'Network Bandwidth (Mbps)': 'عرض نطاق الشبكة (Mbps)', 'Aggregated inbound & outbound traffic': 'إجمالي حركة البيانات الواردة والصادرة',
  'No network telemetry recorded': 'لم تُسجل بيانات للشبكة', 'Connect an infrastructure provider to stream throughput': 'أضف مزود بنية تحتية لعرض حركة الشبكة',
  'System Events': 'أحداث النظام', 'No system events logged': 'لا توجد أحداث مسجلة', 'Security & Management Audit': 'سجل الأمان والإدارة',
  'No recent audit logs': 'لا توجد سجلات تدقيق حديثة', 'Aggregated Uplink Throughput': 'إجمالي حركة وصلات الشبكة',
  'Real-time Gbps throughput across all physical NIC interfaces': 'حركة مباشرة عبر جميع بطاقات الشبكة الفعلية',
  'Compute & Memory Utilization (%)': 'استخدام المعالج والذاكرة (%)', 'Infrastructure Inventory': 'جرد البنية التحتية',
  'Docker Containers & Daemon': 'حاويات Docker والخدمة', 'Refresh Containers': 'تحديث الحاويات', 'Refreshing...': 'جارٍ التحديث...',
  'Compute Nodes & Physical Blades': 'عُقد الحوسبة والخوادم الفعلية', 'Refresh Hardware': 'تحديث الأجهزة',
  'Node Architecture': 'معمارية الجهاز', 'Type Protocol': 'نوع البروتوكول',
  'System RAM': 'ذاكرة النظام', 'Physical Storage': 'التخزين الفعلي', 'Node Uptime': 'مدة تشغيل الجهاز',
  'Mounted Datastores': 'مخازن البيانات المتصلة', 'Virtual Switches & Port Groups': 'المحولات الافتراضية ومجموعات المنافذ',
  'Host:': 'المضيف:', 'Physical Uplinks:': 'وصلات الشبكة الفعلية:', 'Link Status:': 'حالة الاتصال:',
  'Type:': 'النوع:', 'Add or refresh an ESXi connection to discover its port groups and networks.': 'أضف اتصال ESXi أو حدّثه لاكتشاف مجموعات المنافذ والشبكات.',
  'VMware Guest Integration State': 'حالة تكامل نظام الضيف', 'Guest Agent Connected': 'وكيل الضيف متصل', 'Hardware Compatibility:': 'توافق الأجهزة:',
  'Host Identifier:': 'معرّف المضيف:', 'Hard Disk 1 (SCSI 0:0)': 'القرص 1 (SCSI 0:0)', 'Thin Provisioned': 'تخصيص مرن للمساحة',
  'Network Adapter 1 (VMXNET3)': 'محول الشبكة 1 (VMXNET3)', 'vSphere PortGroup': 'مجموعة منافذ vSphere',
  'Power On': 'تشغيل', 'Power Off': 'إيقاف التشغيل', 'Restart': 'إعادة التشغيل', 'Suspend': 'تعليق', 'Resume': 'استئناف',
  'vCPU Cores': 'أنوية المعالج الافتراضي', 'Allocated Memory': 'الذاكرة المخصصة', 'Virtual Disk': 'القرص الافتراضي',
  'Continuous': 'مستمر', 'IP Address:': 'عنوان IP:', 'VMware Tools:': 'أدوات VMware:', 'Promiscuous: Reject': 'الوضع المختلط: مرفوض'
};

const sourceText = new WeakMap<Text, string>();

function translateVisibleText(language: 'en' | 'ar') {
  const nodes: Text[] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  for (const node of nodes) {
    const parent = node.parentElement;
    if (!parent || ['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'CODE', 'PRE'].includes(parent.tagName)) continue;
    const current = node.textContent ?? '';
    let original = sourceText.get(node);
    if (original === undefined) {
      original = current;
      sourceText.set(node, original);
    } else {
      const savedTranslation = arabicText[original.trim()];
      const wasTranslated = savedTranslation && current.trim() === savedTranslation;
      if (current !== original && !wasTranslated) {
        original = current;
        sourceText.set(node, original);
      }
    }
    const trimmed = original.trim();
    const translated = language === 'ar' ? arabicText[trimmed] : undefined;
    if (translated) {
      const leading = original.match(/^\s*/)?.[0] || '';
      const trailing = original.match(/\s*$/)?.[0] || '';
      node.textContent = `${leading}${translated}${trailing}`;
    } else if (language === 'en' && node.textContent !== original) {
      node.textContent = original;
    }
  }
  const attrs = ['title', 'placeholder', 'aria-label'];
  document.querySelectorAll<HTMLElement>('[title], [placeholder], [aria-label]').forEach(element => {
    for (const attr of attrs) {
      const value = element.getAttribute(attr);
      if (!value) continue;
      const key = `data-source-${attr}`;
      const original = element.getAttribute(key) || value;
      if (!element.hasAttribute(key)) element.setAttribute(key, original);
      element.setAttribute(attr, language === 'ar' ? (arabicText[original] || original) : original);
    }
  });
}

type Language = 'en' | 'ar';
type Theme = 'dark' | 'light';
interface AppearanceContextValue {
  language: Language;
  theme: Theme;
  isArabic: boolean;
  toggleLanguage: () => void;
  toggleTheme: () => void;
  t: (english: string, arabic: string) => string;
}

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

export const AppearanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>(() => localStorage.getItem('noc_language') === 'ar' ? 'ar' : 'en');
  const [theme, setTheme] = useState<Theme>(() => localStorage.getItem('noc_theme') === 'light' ? 'light' : 'dark');

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('noc_language', language);
    localStorage.setItem('noc_theme', theme);
  }, [language, theme]);

  useEffect(() => {
    let observer: MutationObserver;
    const apply = () => {
      observer?.disconnect();
      translateVisibleText(language);
      observer?.observe(document.body, { childList: true, subtree: true, characterData: true });
    };
    apply();
    observer = new MutationObserver(apply);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [language]);

  const value = useMemo(() => ({
    language,
    theme,
    isArabic: language === 'ar',
    toggleLanguage: () => setLanguage(current => current === 'ar' ? 'en' : 'ar'),
    toggleTheme: () => setTheme(current => current === 'dark' ? 'light' : 'dark'),
    t: (english: string, arabic: string) => language === 'ar' ? arabic : english
  }), [language, theme]);

  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
};

export const useAppearance = () => {
  const value = useContext(AppearanceContext);
  if (!value) throw new Error('useAppearance must be used within AppearanceProvider');
  return value;
};
