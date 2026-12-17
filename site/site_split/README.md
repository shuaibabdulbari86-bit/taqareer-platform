# منصة التوثيق الذكي (تقارير) — دليل هيكل المشروع

تم تقسيم الملف القديم `index.html` (نحو 504 KB) إلى ملفات صغيرة حسب الوظيفة، **دون تغيير أي سلوك**:
الصفحة تعمل وتُرسم بنفس الطريقة، وكل CSS وJS كما كان حرفيًا — فقط في ملفات منفصلة.

## الهيكل

```
site/
├── index.html            ← هيكل الصفحة (HTML) + روابط ملفات CSS وJS بالترتيب
├── home.html             ← الصفحة الرئيسية (تُعرض داخل iframe)
├── owner.html            ← لوحة إدارة التقارير
├── sw.js                 ← Service Worker (التخزين دون اتصال)
├── manifest.webmanifest
├── icons/
├── css/                  ← 21 ملف أنماط (مرقّمة بترتيب التحميل)
└── js/
    ├── panels/           ← لوحتا «التخصيص» و«تعبئة البيانات» (كانتا في الجذر)
    ├── data/  core/  config/  state/  storage/
    ├── render/  features/  evidence/  ui/  templates/  main/
    └── ...               ← 46 ملف JS (مرقّمة بترتيب التحميل)
```

## قاعدة مهمة: الترتيب

- ملفات JS **سكربتات عادية** (وليست modules): تتشارك المتغيرات والدوال العامة مثل `S` و`T` و`render()` و`$()`.
  لذلك **ترتيب `<script>` في `index.html` مهم**، وأرقام أسماء الملفات تعكس هذا الترتيب.
- ملفات CSS: الأحدث يتغلّب على الأقدم، فالترتيب مهم أيضًا (الأرقام تعكسه).
- لا تستخدم `import`/`export` داخل هذه الملفات.

## أين أعدّل؟

| أريد... | افتح |
|---|---|
| إضافة/تعديل نوع تقرير وحقوله | `js/config/03-report-types.js` و`07-more-report-types.js` |
| تعديل نصوص التعبئة التلقائية النموذجية | `js/config/04-sample-texts.js` |
| تعديل شكل الصفحة/الغلاف/الختام | `js/render/` (ملفات 11 – 15 و25) |
| تعديل الحفظ أو التراجع/الإعادة | `js/storage/09-persistence-history.js` |
| تعديل رفع الشواهد وباركود QR | الرفع في `js/evidence/`، والرسم والتصاميم في `js/render/19-render-engine.js` و`../assets/qr-design-1.png` إلى `qr-design-4.png` |
| تعديل حفظ/مشاركة PDF | `js/features/31-pdf-export.js` |
| تعديل نافذة اختيار القالب وتصاميمه الجاهزة | `js/templates/` |
| تعديل ألوان الموقع ومتغيراتها | `css/01-variables.css` |
| تعديل الوضع الداكن | `css/19-dark-editor-theme.css` و`20-dark-theme-overrides.css` |
| تعديل مظهر ورقة التقرير نفسها | `css/02-report-engine.css` |

## ملفات JS (بترتيب التحميل)

| الملف | المحتوى |
|---|---|
| `data/01-logos.js` | شعارات الوزارة/القوالب (صور مضمّنة Base64) |
| `core/02-utils.js` | أدوات أساسية: مفتاح الحفظ KEY والدالتان $ و el |
| `config/03-report-types.js` | أنواع التقارير الأساسية (T) والحقول والإطار الافتراضي لكل نوع |
| `config/04-sample-texts.js` | لوحة الألوان PAL ونصوص التعبئة النموذجية PO |
| `core/05-helpers.js` | دوال مساعدة عامة: pick/pool وخيارات القالب tplOpt/tplSet وFR (إطار الصفحة) |
| `state/06-state.js` | حالة المحرر S وتحميلها من localStorage |
| `config/07-more-report-types.js` | أنواع تقارير إضافية (تحليل النتائج، استراتيجية، يوم عالمي، تطوعي، درس تطبيقي، محضر) + القوالب الجاهزة |
| `state/08-defaults.js` | القيم الافتراضية وترحيل البيانات القديمة، والسنة الهجرية |
| `storage/09-persistence-history.js` | الحفظ (localStorage وIndexedDB) والتراجع/الإعادة والتنبيهات toast |
| `render/10-editable-fields.js` | قراءة/كتابة الحقول القابلة للتحرير وبناء عناصر الإدخال (get/set/ed/hed/list) |
| `render/11-frame-and-logo.js` | الشعار وإطار الصفحة frame() وزخارفه |
| `render/12-cover-and-sections.js` | الغلاف القياسي وأقسام المحتوى (xsecs/body/appr) |
| `render/13-fields-and-tables.js` | جداول الحقول والتخطيط التلقائي وعناصر الوسائط (fiEl/evCanvas) |
| `render/14-content-by-type.js` | محتوى كل نوع تقرير (مهام، PLC، بطاقة، زيارة، قياسي) |
| `render/15-evidence-and-end.js` | كتل الشواهد وصفحة الختام |
| `features/16-auto-fill.js` | التعبئة التلقائية الذكية (fillAll/remoteFill) |
| `features/17-editor-bridge.js` | الجسر بين المحرر ولوحة «تعبئة البيانات» (fill-panel.js) |
| `features/18-field-control.js` | التحكم في الحقول: إعادة التسمية/الحذف/الاستعادة وإضافة حقل |
| `render/19-render-engine.js` | محرك الرسم render/renderNow ورمز QR |
| `evidence/20-cloud-api.js` | إعدادات الشواهد السحابية وروابطها ورموزها |
| `evidence/21-evidence-queue-ui.js` | قائمة رفع الشواهد ومعرضها ونافذة QR |
| `evidence/22-evidence-events-upload.js` | أحداث نافذة الشواهد ورفع/حذف الملفات سحابيًا |
| `ui/23-progress-nav.js` | شريط التقدم والتنقل بين الصفحات وترقيمها |
| `ui/24-fonts-and-qr-loader.js` | تحميل الخطوط ومكتبة QR عند الطلب |
| `render/25-special-covers.js` | أغلفة خاصة (نافس، المناسبات) |
| `render/26-pagination.js` | التقسيم التلقائي للصفحات ومراقبة تغيّر الحجم |
| `features/27-test-analysis-table.js` | جداول «تحليل نتائج الاختبارات» |
| `ui/28-type-and-basic-controls.js` | عناصر التحكم الأساسية: نوع التقرير، المدرسة، الصور |
| `features/29-clear-and-undo.js` | مسح بيانات التقرير والتراجع عنه |
| `features/30-focus-and-checks.js` | مراجعة الحقول الناقصة والانتقال إليها |
| `features/31-pdf-export.js` | معاينة وحفظ ومشاركة PDF والطباعة |
| `ui/32-theme-and-look.js` | تطبيق المظهر والوضع الفاتح/الداكن |
| `ui/33-design-controls.js` | عناصر التصميم: الإطار واللون والخط والحجم، التصدير/الاستيراد |
| `features/34-titles-and-logo.js` | عناوين التوثيق الجاهزة وشعار المدرسة |
| `ui/35-fit-and-nav-sync.js` | ملاءمة الورقة للشاشة ومزامنة أزرار التنقل |
| `ui/36-settings-panel.js` | لوحة التخصيص (فتح/إغلاق/سحب) وأزرار الشريط السفلي |
| `features/37-saved-reports-library.js` | مكتبة «تقاريري المحفوظة» |
| `templates/38-template-data.js` | بيانات القوالب وفئاتها والأحدث استخدامًا |
| `ui/39-customization-hint.js` | تلميح «خيارات التخصيص متاحة» |
| `templates/40-template-picker.js` | نافذة اختيار نوع التقرير وبحثها وأوامر ⌘K |
| `templates/41-design-gallery.js` | معرض التصاميم الجاهزة ومعاينتها |
| `templates/42-template-dialog-events.js` | أحداث نافذة القوالب (فتح/إغلاق/بحث/اختصارات) |
| `main/43-bootstrap.js` | التشغيل الأولي: تعريف window.REPORTS_EDITOR ثم أول رسم للتقرير وتحميل الصور المحفوظة |
| `main/44-pwa-register.js` | تسجيل Service Worker (PWA) |
| `main/45-accessibility-and-date-hint.js` | إتاحة الحقول لقارئ الشاشة + اقتراح تاريخ اليوم |
| `main/46-home-navigation.js` | التنقل بين الصفحة الرئيسية (iframe) والمحرر ومزامنة الوضع الداكن |

## ملفات CSS (بترتيب التحميل)

| الملف | المحتوى |
|---|---|
| `01-variables.css` | المتغيرات الأساسية وهوية «حبر وورق» |
| `02-report-engine.css` | محرك التقارير: صفحة التقرير وإطاراتها (نمط الوزارة) |
| `03-fields-and-buttons.css` | تحسينات الحقول والأزرار + إتاحة وأهداف اللمس |
| `04-mobile-first-identity.css` | الهوية الجديدة — الجوال أولاً |
| `05-customization-window.css` | نافذة التخصيص الموحّدة |
| `06-fill-data-window.css` | نافذة تعبئة البيانات |
| `07-site-identity-upgrade.css` | ترقية الهوية البصرية للموقع (الأشرطة والقوائم والنوافذ) |
| `08-evidence-window.css` | نافذة إدارة الشواهد والباركود |
| `09-choice-cards-and-palette.css` | Choice Cards وCommand Palette وSegmented Control |
| `10-desktop-bottom-bar-inspector.css` | الشريط السفلي على الويندوز + قائمة التخصيص (Inspector) |
| `11-filter-bar-and-templates.css` | شريط التصفية والأخيرة والنماذج الجاهزة |
| `12-smart-dropdowns.css` | القوائم المنسدلة الذكية (Disclosure Accordion) |
| `13-save-panel.css` | لوحة الحفظ #dlgQr |
| `14-home-frame.css` | إطار الصفحة الرئيسية (home-frame-style) |
| `15-custom-hint.css` | تلميح التخصيص + شريط التطبيق (custom-hint-home-style) |
| `16-light-theme-navigation.css` | الوضع الفاتح والتنقل (unified-light-theme-and-navigation) |
| `17-design-gallery.css` | معرض التصاميم الجاهزة (ready-design-gallery-style) |
| `18-program-ready-frame.css` | إطار البرامج الجاهزة (program-ready-frame-style) |
| `19-dark-editor-theme.css` | الوضع الداكن للمحرر (bespoke-dark-editor-theme) |
| `20-dark-theme-overrides.css` | تعديلات الوضع الداكن النهائية (requested-dark-theme-only) |

## عند الإضافة أو التعديل

1. **ملف JS/CSS جديد:** أضف وسم `<script>` أو `<link>` في `index.html` في المكان المناسب من الترتيب،
   **وأضف مساره أيضًا إلى `APP_SHELL` في `sw.js`** كي يعمل دون اتصال.
2. أضف أي صور تصميم جديدة إلى `APP_SHELL` في `sw.js` وغيّر `CACHE_NAME` كي تعمل دون اتصال.
3. **غيّر `CACHE_NAME` في `sw.js`** (مثل `v9-0` ← `v9-1`) عند إضافة/حذف/إعادة تسمية ملفات.
   تعديل محتوى ملف موجود يصل للمستخدمين تلقائيًا (الشبكة أولًا ثم الكاش).
4. دوال JS تُعرَّف على النطاق العام، فتجنّب أسماء تتعارض مع خصائص `window`
   (مثل `name` و`top` و`status` و`open` و`print`).

## ما الذي تغيّر عن النسخة القديمة؟

- `index.html` أصبح HTML فقط (نحو 57 KB بدل 504 KB؛ المتبقي معظمه أيقونات Base64 في `<head>`).
- كل كتل `<style>` والسكربت الكبير (≈1900 سطر) نُقلت إلى `css/` و`js/` كما هي، مع ترويسة تعريفية في أول كل ملف.
- `customization-panel.js` و`fill-panel.js` و`fill-panel.css` نُقلت إلى `js/panels/` و`css/`.
- `sw.js`: حُدّثت قائمة الملفات المخزَّنة، وأُضيف تخزين ملفات `.js/.css` (ضروري لأنها لم تعد مضمّنة في الصفحة)، ورُفع رقم الإصدار إلى `v9-0`.
- تعديلان صغيران لازمان لعمل التقسيم: نُقل تعريف `window.REPORTS_EDITOR` إلى `js/main/43-bootstrap.js`
  (لأنه يشير لدوال معرّفة في ملفات لاحقة)، وعُرِّف المتغير `designPreviewFrame` مبكرًا في `js/state/06-state.js`.
