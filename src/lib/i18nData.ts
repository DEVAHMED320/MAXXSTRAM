export interface WorldLanguageOption {
  code: string;
  name: string;
  nativeName: string;
  rtl?: boolean;
}

export const EN_MESSAGES = {
  // Navigation & Header
  'nav.home': 'Home',
  'nav.subscriptions': 'Plans',
  'nav.payment': 'Payment',
  'nav.account': 'Sign In',
  'nav.accountUser': '{name}',
  'lang.button': 'Language',
  'lang.searchPlaceholder': 'Search language...',
  'lang.autoDetect': 'Auto-detect',
  'lang.translating': 'Translating...',
  'lang.translateCustom': 'Translate to "{query}"',
  'lang.baseEnglish': 'English',

  // Hero - Shorter & More Professional
  'hero.kicker': 'Professional IPTV Platform',
  'hero.title': 'Premium 4K Streaming · 365-Day Annual Plans',
  'hero.subtitle':
    'Ultra-HD IPTV subscriptions with 18K+ channels, instant Binance Pay activation, and secure account management.',
  'hero.ctaBrowse': 'View Plans',
  'hero.ctaPayment': 'How It Works',
  'hero.captionLeft': 'Live Sports · 4K Movies · Premium Content',
  'hero.captionRight': 'Instant activation after payment verification',
  'hero.statChannels': '18,500+ Channels',
  'hero.statDuration': '365 Days',
  'hero.statDurationLabel': 'Renewable annually',
  'hero.statPayment': 'USDT Pay',
  'hero.statPaymentLabel': 'Secure crypto payment',
  'hero.statAccount': 'Portal',
  'hero.statAccountLabel': 'Full account access',

  // Catalog - Concise
  'catalog.kicker': 'Choose Your Plan',
  'catalog.title': 'Annual Subscription Plans',
  'catalog.tabAll': 'All',
  'catalog.tabTop': 'Premium',
  'catalog.tabPopular': 'Popular',
  'catalog.tabNew': 'New',
  'catalog.tabStandard': 'Budget',
  'cat.top': 'Premium',
  'cat.popular': 'Best Seller',
  'cat.new': 'New',
  'cat.standard': 'Value',
  'plan.channels': '{count}+ Channels',
  'plan.vod': '{count}+ VOD',
  'plan.perYear': 'USDT/yr',
  'plan.subscribeNow': 'Subscribe',

  // Payment Flow - Professional
  'flow.kicker': 'Simple Process',
  'flow.title': 'Activate in 3 Steps',
  'flow.step1Title': '1. Pay with Binance',
  'flow.step1Desc':
    'Transfer USDT via Binance Pay using our QR code or Pay ID.',
  'flow.step2Title': '2. Upload Proof',
  'flow.step2Desc':
    'Submit payment screenshot for instant verification.',
  'flow.step3Title': '3. Activate & Stream',
  'flow.step3Desc':
    'Access your credentials and start streaming immediately.',
  'telegram.title': 'Need Support?',
  'telegram.desc':
    'Join Telegram for instant help and updates.',
  'telegram.cta': 'Open Telegram',

  // Footer - Minimal
  'footer.copyright': '© {year} {brand}',
  'footer.clientAccount': 'Account',
  'footer.adminPanel': 'Admin',
  'footer.youtube': 'YouTube',
  'footer.facebook': 'Facebook',

  // Support
  'support.telegram': 'Chat',
  'chat.header': '{brand} Support',
  'chat.subheader': 'Live assistance',
  'chat.welcome':
    'How can we help you today?',
  'chat.you': 'You',
  'chat.adminSender': 'Support',
  'chat.namePlaceholder': 'Name (optional)',
  'chat.inputPlaceholder': 'Type message...',
  'chat.send': 'Send',

  // Checkout - Streamlined
  'checkout.renewalLabel': 'Renewal (365 Days)',
  'checkout.newLabel': 'New Subscription',
  'checkout.step1': 'Payment',
  'checkout.step2': 'Verification',
  'checkout.step3': 'Activation',
  'checkout.authTitle': 'Create account to access credentials',
  'checkout.authDesc':
    'Your activation details will be delivered directly to your account.',
  'checkout.subscriberAccountTitle': 'Account Details',
  'checkout.tabRegister': 'New Account',
  'checkout.tabLogin': 'Sign In',
  'checkout.fullName': 'Full Name',
  'checkout.phoneOptional': 'Phone (optional)',
  'checkout.email': 'Email',
  'checkout.password': 'Password',
  'checkout.totalDue': 'Total: ${price} USDT',
  'checkout.continuePay': 'Continue',
  'checkout.scanQr': 'Scan QR code',
  'checkout.amountToSend': 'Amount',
  'checkout.payIdLabel': 'Pay ID',
  'checkout.copyId': 'Copy',
  'checkout.copied': 'Copied',
  'checkout.durationNote': '{days} days (1 year renewable)',
  'checkout.paidNext': 'Upload Proof',
  'checkout.verifyTitle': 'Payment Verification',
  'checkout.verifyDesc':
    'Upload your payment screenshot for verification.',
  'checkout.uploadLabel': 'Payment Screenshot',
  'checkout.uploadPrompt': 'Upload screenshot',
  'checkout.uploadFormats': 'PNG, JPG, WebP',
  'checkout.changeImage': 'Change',
  'checkout.txIdLabel': 'Transaction ID (optional)',
  'checkout.noteLabel': 'Device/Note (optional)',
  'checkout.backToPay': 'Back',
  'checkout.submitProof': 'Submit',
  'checkout.submitting': 'Submitting...',
  'checkout.doneTitle': 'Order Received',
  'checkout.doneDesc':
    'Order {order} pending review. Check your account for activation.',
  'checkout.orderNumberLabel': 'Order',
  'checkout.selectedPlan': 'Plan',
  'checkout.validity': 'Duration',
  'checkout.validityVal': '365 days',
  'checkout.orderStatus': 'Status',
  'checkout.statusPending': 'Pending',
  'checkout.telegramFollowupTitle': 'Confirm on Telegram',
  'checkout.telegramFollowupDesc':
    'Screenshot this confirmation and send to Telegram for faster processing.',
  'checkout.telegramFollowupBtn': 'Confirm via Telegram',
  'checkout.goToAccount': 'My Account',
  'checkout.backToStore': 'Back',
  'checkout.accountsQty': 'Accounts',
  'checkout.unitPriceNote': '${unit}/account',
  'checkout.promoCodeLabel': 'Promo Code',
  'checkout.promoPlaceholder': 'Code...',
  'checkout.promoApply': 'Apply',
  'checkout.promoRemove': 'Remove',
  'checkout.promoApplied': '{code} (-{percent}%) · Saved ${saved}',
  'checkout.subtotalLabel': 'Subtotal ({qty})',
  'checkout.accountsSummary': '{qty} Accounts',
  'checkout.promoSummary': '{code} (-{percent}%)',

  // Promo Card - Compact
  'promo.cardBadge': 'Offer',
  'promo.cardTitle': 'Active Promo Codes',
  'promo.cardDesc': 'Apply at checkout for instant discount.',
  'promo.discountTag': '{percent}% OFF',
  'promo.copyCode': 'Copy',
  'promo.minimize': 'Hide',
  'promo.expand': 'Show',
  'promo.close': 'Close',

  // Portal - Professional & Concise
  'portal.backToStore': 'Store',
  'portal.title': 'My Account',
  'portal.logout': 'Logout',
  'portal.kicker': 'Account Portal',
  'portal.welcome': 'Welcome, {name}',
  'portal.subtitle':
    'Manage subscriptions, view credentials, and renew plans.',
  'portal.activeCount': 'Active',
  'portal.pendingCount': 'Pending',
  'portal.totalOrders': 'Total',
  'portal.tabOrders': 'Orders',
  'portal.tabActive': 'Active',
  'portal.tabNew': 'New Plan',
  'portal.tabSupport': 'Support',
  'portal.activeHeading': 'Active Subscriptions',
  'portal.refresh': 'Refresh',
  'portal.loading': 'Loading...',
  'portal.emptyTitle': 'No active subscriptions',
  'portal.emptyDesc':
    'Your activated plans will appear here after payment verification.',
  'portal.activeTag': '{order}',
  'portal.renewBtn': 'Renew (+365 Days)',
  'portal.chronoTitle': 'Live Timer',
  'portal.chronoLiveBadge': 'Active',
  'portal.chronoDays': 'Days',
  'portal.chronoHours': 'Hrs',
  'portal.chronoMinutes': 'Min',
  'portal.chronoSeconds': 'Sec',
  'portal.activatedOn': 'Start: {date}',
  'portal.dailyTracker': 'Progress',
  'portal.daysRemaining': '{days} of {total} days',
  'portal.daysUsed': 'Used: {days}',
  'portal.expiresOn': 'Expires: {date}',
  'portal.credentialsHeading': 'Credentials',
  'portal.credCode': 'Activation Code',
  'portal.credHost': 'Host',
  'portal.credUser': 'Username',
  'portal.credPass': 'Password',
  'portal.credM3u': 'M3U URL',
  'portal.copy': 'Copy',
  'portal.pendingHeading': 'Orders',
  'portal.ordersEmptyTitle': 'No orders',
  'portal.ordersEmptyDesc':
    'Submit a plan order to track verification status.',
  'portal.ordersGoNew': 'Order Plan',
  'portal.statusPendingLabel': 'Pending',
  'portal.statusActiveLabel': 'Active',
  'portal.statusRejectedLabel': 'Rejected',
  'portal.confirmOnTelegram': 'Telegram',
  'portal.newSubHeading': 'Order New Plan',
  'portal.newSubDesc':
    'Choose an annual package and complete payment.',
  'portal.viewAllInStore': 'View all',
  'portal.supportTitle': 'Support',
  'portal.supportDesc':
    'Chat directly with our support team.',
  'portal.supportEmpty':
    'Describe your issue below.',
  'portal.supportPlaceholder': 'Type your message...',

  // Auth - Minimal
  'auth.adminSetupTitle': 'Admin Setup',
  'auth.adminLoginTitle': 'Admin Login',
  'auth.clientTitle': 'Account',
  'auth.signInTab': 'Login',
  'auth.registerTab': 'Register',
  'auth.registerTitle': 'Create Account',
  'auth.adminSetupNote':
    'Create admin account to manage platform.',
  'auth.purchaseOnlyNote':
    'Accounts created with purchase.',
  'auth.nameLabel': 'Name',
  'auth.namePlaceholder': 'Your full name',
  'auth.phoneLabel': 'Phone',
  'auth.optional': 'optional',
  'auth.passwordHint': 'Minimum 6 characters',
  'auth.adminSetupBtn': 'Create Admin',
  'auth.adminLoginBtn': 'Login',
  'auth.createAccountBtn': 'Create',
  'auth.registerBtn': 'Create Account',
  'auth.signInBtn': 'Sign In',
  'auth.registerSuccess': 'Account created successfully! You can now purchase a subscription.',
  'auth.processing': 'Loading...',

  // Admin - Professional
  // اسم لوحة الإدارة كما يظهر في العنوان
  'admin.console': 'Admin',
  // زر للانتقال لصفحة المتجر العامة
  'admin.store': 'Store',
  // زر تسجيل الخروج من لوحة الإدارة
  'admin.signOut': 'Logout',
  // بادئة مسار التنقل في لوحة الإدارة
  'admin.breadcrumbPrefix': 'Admin',
  // زر تحديث البيانات يدوياً
  'admin.refreshData': 'Refresh',
  // نص التحميل أثناء جلب البيانات
  'admin.loading': 'Loading...',

  // --- شريط التنقل الجانبي ---
  // قسم الإحصائيات والزوار
  'admin.navOverview': 'Analytics',
  // قسم إدارة الباقات
  'admin.navPlans': 'Plans',
  // قسم مراجعة الطلبات والمدفوعات
  'admin.navOrders': 'Orders',
  // قسم الدردشة مع الحرفاء
  'admin.navChats': 'Support',
  // قسم أكواد البرومو
  'admin.navPromos': 'Promos',
  // قسم الإعدادات العامة
  'admin.navSettings': 'Settings',

  // --- صفحة الإحصائيات ---
  // عنوان صفحة الإحصائيات
  'admin.overviewTitle': 'Analytics',
  // وصف مختصر لما تعرضه الصفحة
  'admin.overviewDesc':
    'Visitor tracking and sales metrics.',
  // عدد زوار اليوم الحالي
  'admin.visitorsToday': 'Today',
  // عدد زوار الشهر الحالي
  'admin.visitorsMonth': 'This Month',
  // عدد زوار السنة الحالية
  'admin.visitorsYear': 'This Year',
  // إجمالي المداخيل بالدولار USDT
  'admin.totalRevenue': 'Revenue (USDT)',
  // إجمالي الاشتراكات المباعة
  'admin.totalSold': 'Sold',
  // عدد الطلبات المؤكدة والمفعّلة
  'admin.confirmed': 'Confirmed',
  // عدد الطلبات التي تنتظر التحقق من الدفع
  'admin.pendingVerification': 'Pending',
  // زر للانتقال مباشرة إلى مراجعة الطلبات المعلقة
  'admin.reviewNow': 'Review',
  // عدد الاشتراكات النشطة حالياً
  'admin.activeSubscriptions': 'Active',
  // نص يظهر عند وجود اشتراكات نشطة الآن
  'admin.liveNow': 'Live',
  // عنوان مخطط حركة الزوار اليومية
  'admin.dailyVisitorsTitle': 'Daily Visitors',
  // أعلى عدد زوار في يوم واحد، {count} يُستبدل بالرقم
  'admin.peak': 'Peak: {count}',
  // عنوان ملخص الزيارات الشهرية
  'admin.monthlySummaryTitle': 'Monthly Summary',
  // عدد الزيارات، {count} يُستبدل بالرقم
  'admin.visitsCount': '{count}',

  // --- صفحة إدارة الباقات ---
  // عنوان صفحة الباقات
  'admin.plansTitle': 'Plans',
  // وصف مختصر لصفحة الباقات
  'admin.plansDesc':
    'Manage subscription plans.',
  // زر إضافة باقة جديدة
  'admin.addNewPlan': 'Add Plan',
  // عنوان عمود اسم الباقة في الجدول
  'admin.colPlan': 'Plan',
  // عنوان عمود التصنيف في الجدول
  'admin.colCategory': 'Category',
  // عنوان عمود السعر في الجدول
  'admin.colPrice': 'Price',
  // عنوان عمود عدد القنوات والأفلام معاً
  'admin.colChannelsVod': 'Ch/VOD',
  // عنوان عمود عدد المبيعات
  'admin.colSales': 'Sales',
  // عنوان عمود حالة الباقة (ظاهرة أو مخفية)
  'admin.colStatus': 'Status',
  // عنوان عمود أزرار الإجراءات (تعديل، حذف)
  'admin.colActions': 'Actions',
  // زر حذف الباقة
  'admin.deletePlan': 'Delete Plan',
  // رسالة تأكيد حذف الباقة
  'admin.deletePlanConfirm': 'Are you sure you want to delete "{title}"?\n\nThis will permanently remove it from the database and it will no longer appear in the store.',
  // حالة الباقة: ظاهرة للزوار في المتجر
  'admin.visible': 'Visible',
  // حالة الباقة: مخفية عن الزوار في المتجر
  'admin.hidden': 'Hidden',

  // --- صفحة الطلبات والمدفوعات ---
  // عنوان صفحة مراجعة الطلبات
  'admin.ordersTitle': 'Orders',
  // وصف مختصر لصفحة الطلبات
  'admin.ordersDesc':
    'Verify payments and activate accounts.',
  // فلتر لعرض جميع الطلبات
  'admin.filterAll': 'All',
  // فلتر لعرض الطلبات قيد الانتظار فقط
  'admin.filterPending': 'Pending',
  // فلتر لعرض الطلبات المفعّلة فقط
  'admin.filterActive': 'Active',
  // فلتر لعرض الطلبات المرفوضة فقط
  'admin.filterRejected': 'Rejected',
  // رسالة تظهر عندما لا توجد طلبات في الفلتر المحدد
  'admin.noOrdersFilter': 'No orders.',
  // عنوان عمود رقم الطلب
  'admin.colOrderNum': 'Order',
  // عنوان عمود اسم الحريف
  'admin.colCustomer': 'Customer',
  // عنوان عمود المبلغ المدفوع
  'admin.colAmount': 'Amount',
  // عنوان عمود معرف معاملة Binance
  'admin.colTxId': 'TxID',
  // عنوان عمود زر التحقق من الدفع
  'admin.colVerify': 'Verify',
  // علامة صغيرة تظهر عند الطلبات التي هي تجديد لاشتراك سابق
  'admin.renewalTag': 'Renewal',
  // زر فتح نافذة فحص الطلب وتفعيله
  'admin.inspectActivate': 'Activate',
  // زر عرض تفاصيل الطلب
  'admin.details': 'Details',

  // --- صفحة الدعم والمحادثات ---
  // عنوان صفحة المحادثات مع الحرفاء
  'admin.chatsTitle': 'Support',
  // وصف مختصر لصفحة الدعم
  'admin.chatsDesc':
    'Respond to customer inquiries.',
  // رسالة تظهر عندما لا توجد محادثات بعد
  'admin.noChats': 'No chats.',
  // إشعار يظهر عندما يبدأ حريف محادثة جديدة
  'admin.startedNewChat': 'New chat',
  // نص تلميح يطلب من الأدمن اختيار محادثة من القائمة
  'admin.selectChatPrompt': 'Select conversation.',
  // اسم يظهر للزوار غير المسجلين في المحادثة
  'admin.websiteVisitor': 'Visitor',
  // اسم الأدمن في المحادثة
  'admin.youAdmin': 'You',
  // placeholder لحقل كتابة الرد في المحادثة
  'admin.replyPlaceholder': 'Reply...',

  // --- صفحة الإعدادات ---
  // عنوان صفحة الإعدادات
  'admin.settingsTitle': 'Settings',
  // وصف مختصر لصفحة الإعدادات
  'admin.settingsDesc':
    'Configure payment and social links.',

  // -- إعدادات الحساب --
  // عنوان قسم تعديل بيانات حساب الأدمن
  'admin.accountSettingsTitle': 'Account Settings',
  // وصف مختصر لقسم إعدادات الحساب
  'admin.accountSettingsDesc': 'Update admin account information',
  // label حقل اسم الأدمن
  'admin.accountNameLabel': 'Admin Name',
  // label حقل البريد الإلكتروني
  'admin.accountEmailLabel': 'Email Address',
  // label حقل كلمة المرور الحالية (مطلوبة للتحقق)
  'admin.accountCurrentPasswordLabel': 'Current Password',
  // label حقل كلمة المرور الجديدة
  'admin.accountNewPasswordLabel': 'New Password',
  // placeholder حقل كلمة المرور الجديدة
  'admin.accountNewPasswordPlaceholder': 'Leave empty to keep current',
  // زر حفظ تعديلات الحساب
  'admin.accountUpdateBtn': 'Update Account',
  // نص يظهر أثناء حفظ تعديلات الحساب
  'admin.accountUpdating': 'Updating...',
  // رسالة نجاح تحديث الحساب
  'admin.accountUpdateSuccess': 'Account updated successfully',
  // رسالة فشل تحديث الحساب
  'admin.accountUpdateError': 'Failed to update account',

  // -- إعدادات المنصة --
  // label حقل اسم المنصة (Brand)
  'admin.brandNameLabel': 'Brand',
  // label حقل ملاحظة الدفع التي تظهر للحرفاء
  'admin.paymentNoteLabel': 'Payment Note',
  // label حقل رابط قناة تيليغرام
  'admin.telegramUrlLabel': 'Telegram',
  // label حقل رابط قناة يوتيوب
  'admin.youtubeUrlLabel': 'YouTube',
  // label حقل رابط صفحة فيسبوك
  'admin.facebookUrlLabel': 'Facebook',
  // label حقل بريد الدعم الفني
  'admin.supportEmailLabel': 'Email',
  // زر حفظ جميع الإعدادات
  'admin.saveSettings': 'Save',
  // نص يظهر أثناء الحفظ
  'admin.saving': 'Saving...',
  // عنوان معاينة رمز QR الحالي لـ Binance
  'admin.qrPreview': 'QR Preview',
  // زر رفع صورة QR مخصصة
  'admin.uploadQr': 'Upload QR',
  // زر استخدام QR التلقائي المولّد من معرف Binance
  'admin.useGeneratedQr': 'Generate QR',

  // --- نافذة مراجعة وتفعيل الطلب ---
  // عنوان فرعي لنافذة التحقق من الدفع
  'admin.modalVerifySubtitle': 'Verification',
  // ترويسة النافذة، {order} رقم الطلب و{plan} اسم الباقة
  'admin.modalOrderHeader': '{order} — {plan}',
  // عنوان قسم صورة إثبات الدفع المرسلة من الحريف
  'admin.uploadedScreenshot': 'Screenshot',
  // label اسم الحريف في النافذة
  'admin.customerLabel': 'Customer',
  // label البريد الإلكتروني للحريف
  'admin.emailLabel': 'Email',
  // label المبلغ المدفوع
  'admin.amountLabel': 'Amount',
  // label معرف معاملة Binance
  'admin.txIdShort': 'TxID',
  // label ملاحظة الحريف المرفقة مع الطلب
  'admin.customerNoteLabel': 'Note',
  // عنوان قسم بيانات التفعيل التي سترسل للحريف
  'admin.credsDeliveredTitle': 'Credentials',
  // ملاحظة توضح أن رابط M3U يتولد تلقائياً إذا تُرك فارغاً
  'admin.m3uAutoNote': 'M3U (auto)',
  // label حقل ملاحظة الأدمن (أو سبب الرفض)
  'admin.adminNoteLabel': 'Admin Note',
  // زر تأكيد الدفع وتفعيل الاشتراك
  'admin.confirmActivateBtn': 'Activate',
  // زر رفض الطلب
  'admin.rejectOrderBtn': 'Reject',

  // --- نموذج إضافة / تعديل باقة ---
  // عنوان نافذة تعديل باقة موجودة
  'admin.editPlanTitle': 'Edit Plan',
  // عنوان نافذة إضافة باقة جديدة
  'admin.newPlanTitle': 'New Plan',
  // label حقل اسم الباقة
  'admin.planTitleLabel': 'Title',
  // label قائمة اختيار تصنيف الباقة (Top، Popular، New، Standard)
  'admin.storeCategoryLabel': 'Category',
  // label حقل الوصف المختصر الذي يظهر تحت اسم الباقة في المتجر
  'admin.shortSubtitleLabel': 'Subtitle',
  // placeholder حقل الوصف المختصر
  'admin.subtitlePlaceholder': 'Enter a short description...',
  // label حقل سعر الباقة بالدولار USDT
  'admin.priceUsdtLabel': 'Price',
  // label حقل مدة الاشتراك بالأيام (عادةً 365)
  'admin.durationDaysLabel': 'Days',
  // label حقل ترتيب ظهور الباقة في المتجر (رقم أصغر = يظهر أولاً)
  'admin.displayOrderLabel': 'Display Order',
  // label حقل عدد القنوات المتاحة في الباقة
  'admin.channelsCountLabel': 'Channels',
  // label حقل عدد الأفلام والمسلسلات (VOD)
  'admin.vodCountLabel': 'VOD',
  // label حقل جودة البث (مثلاً: 4K، FHD)
  'admin.qualityLabel': 'Quality',
  // label حقل عدد الأجهزة المسموح باستخدامها في نفس الوقت
  'admin.devicesLabel': 'Devices',
  // label حقل المميزات، كل ميزة في سطر جديد
  'admin.featuresLabel': 'Features',
  // placeholder منطقة كتابة المميزات
  'admin.featuresPlaceholder': 'Each feature on a new line...',
  // تلميح يوضح للأدمن كيف تُعرض المميزات
  'admin.featuresHint': 'Each line will be displayed as a separate feature',
  // checkbox لتفعيل الباقة وعرضها للزوار في المتجر
  'admin.activeVisibleCheck': 'Active',

  // -- عناوين أقسام نموذج الباقة --
  // قسم المعلومات الأساسية (الاسم، التصنيف، الوصف)
  'admin.planInfoSection': 'Plan Information',
  // قسم السعر والمدة
  'admin.pricingSection': 'Pricing & Duration',
  // قسم المحتوى (القنوات، VOD)
  'admin.contentSection': 'Content',
  // قسم المواصفات التقنية (الجودة، عدد الأجهزة)
  'admin.technicalSection': 'Technical Specifications',
  // قسم صورة الباقة
  'admin.imageSection': 'Plan Image',
  // قسم المميزات والفوائد
  'admin.featuresSection': 'Features & Benefits',
  // قسم حالة الظهور (مفعّل أو مخفي)
  'admin.visibilitySection': 'Visibility Status',

  // -- أزرار رفع الصورة --
  // label منطقة رفع الصورة
  'admin.uploadImageLabel': 'Upload New Image',
  // نص داخل منطقة الرفع يدعو للنقر
  'admin.clickToUpload': 'Click to upload',
  // نص الحجم الأقصى للملف
  'admin.maxSize': 'max',
  // عنوان معاينة الصورة المختارة
  'admin.imagePreview': 'Preview',

  // -- أزرار النموذج --
  // زر إلغاء وإغلاق النافذة
  'admin.cancel': 'Cancel',
  // زر حفظ الباقة
  'admin.savePlan': 'Save',

  // --- صفحة البرومو ---
  // عنوان صفحة أكواد البرومو
  'admin.promosTitle': 'Promos',
  // وصف مختصر لصفحة البرومو
  'admin.promosDesc':
    'Manage discount codes.',
  // عنوان قسم التحكم في البطاقة الخارجية للبرومو في المتجر
  'admin.promoBannerControlTitle': 'Banner',
  // حالة البطاقة: ظاهرة في المتجر
  'admin.promoBannerVisible': 'Visible',
  // حالة البطاقة: مخفية عن المتجر
  'admin.promoBannerHidden': 'Hidden',
  // زر إظهار بطاقة البرومو في المتجر
  'admin.promoBannerToggleOn': 'Show',
  // زر إخفاء بطاقة البرومو من المتجر
  'admin.promoBannerToggleOff': 'Hide',
  // label حقل عنوان بطاقة البرومو الظاهرة في المتجر
  'admin.promoBannerCustomTitle': 'Headline',
  // placeholder حقل عنوان البطاقة
  'admin.promoBannerCustomPlaceholder': 'e.g. 25% OFF',
  // زر حفظ إعدادات البطاقة
  'admin.promoBannerSaveBtn': 'Save',
  // عنوان قسم إنشاء كود برومو جديد
  'admin.promoCreateTitle': 'New Code',
  // label حقل نص كود البرومو
  'admin.promoCodeInputLabel': 'Code',
  // label حقل نسبة الخصم بالمئة
  'admin.promoPercentLabel': 'Discount %',
  // checkbox لتفعيل الكود مباشرة عند الإنشاء
  'admin.promoActiveCheck': 'Active',
  // زر إنشاء الكود
  'admin.promoCreateBtn': 'Create',
  // عنوان عمود الكود في جدول البرومو
  'admin.promoColCode': 'Code',
  // عنوان عمود نسبة الخصم
  'admin.promoColDiscount': 'Discount',
  // عنوان عمود عدد مرات الاستخدام
  'admin.promoColUses': 'Uses',
  // عنوان عمود حالة الكود (مفعّل أو معطّل)
  'admin.promoColStatus': 'Status',
  // حالة الكود: مفعّل ويعمل
  'admin.promoStatusActive': 'Active',
  // حالة الكود: معطّل ولا يعمل
  'admin.promoStatusDisabled': 'Disabled',
  // رسالة تظهر عندما لا توجد أكواد برومو بعد
  'admin.promoEmpty': 'No codes.',
  // زر نشر كود البرومو على البانر الإشهاري
  'admin.promoPublishBtn': 'Publish',
  // tooltip زر النشر
  'admin.promoPublishTitle': 'Publish to banner',
  // رسالة نجاح النشر
  'admin.promoPublishedSuccess': 'Published to banner!',
  // رسالة تأكيد حذف كود البرومو
  'admin.confirmDeletePromo': 'Delete this promo code? This action cannot be undone.',

  // --- تفعيل الحسابات ---
  // label رقم الحساب من إجمالي الحسابات، {index} و{total} يُستبدلان بالأرقام
  'admin.accountSlotLabel': '#{index}/{total}',
  // زر توليد بيانات تلقائية لكل الحسابات، {qty} يُستبدل بعدد الحسابات
  'admin.autoFillAllAccounts': 'Auto-fill {qty}',
  'portal.accountNumbered': '#{index}/{total}',

  // Floating Telegram Support
};

export type TranslationKey = keyof typeof EN_MESSAGES;

export const AR_MESSAGES: Record<TranslationKey, string> = {
  'nav.home': 'الرئيسية',
  'nav.subscriptions': 'الاشتراكات',
  'nav.payment': 'الدفع والتفعيل',
  'nav.account': 'حسابي / الدخول',
  'nav.accountUser': 'حسابي · {name}',
  'lang.button': 'اللغة',
  'lang.searchPlaceholder': 'ابحث عن أي لغة في العالم...',
  'lang.autoDetect': 'التعرف التلقائي على لغة المتصفح',
  'lang.translating': 'جاري الترجمة...',
  'lang.translateCustom': 'ترجمة إلى "{query}"',
  'lang.baseEnglish': 'English (اللغة الأساسية)',

  'hero.kicker': 'منصة رقمية متكاملة · اشتراكات سنوية 4K · دفع عبر Binance Pay',
  'hero.title': 'تجربة بث سينمائي متكاملة لمدة عام كامل وقابلة للتجديد',
  'hero.subtitle':
    'اشترك في باقات IPTV عالية الدقة لأحدث الأفلام، المسلسلات، والقنوات الرياضية المباشرة، مع دفع آمن عبر Binance Pay وتفعيل مباشر داخل حسابك.',
  'hero.ctaBrowse': 'تصفح الباقات السنوية',
  'hero.ctaPayment': 'طريقة الدفع عبر Binance',
  'hero.captionLeft': 'رياضة مباشرة · أفلام ومسلسلات 4K · وثائقيات وبرامج أطفال',
  'hero.captionRight': 'تفعيل فوري بعد التحقق عبر Binance Pay',
  'hero.statChannels': 'قناة مباشرة عالمية ورياضية',
  'hero.statDuration': '365 يوم',
  'hero.statDurationLabel': 'مدة كل اشتراك قابل للتجديد',
  'hero.statPayment': 'Binance Pay',
  'hero.statPaymentLabel': 'دفع مباشر عبر QR أو المعرف',
  'hero.statAccount': 'حسابك الشخصي',
  'hero.statAccountLabel': 'استلام الكود ومتابعة الأيام',

  'catalog.kicker': 'باقات سنوية لكل الاحتياجات',
  'catalog.title': 'تصفح الاشتراكات المصنفة',
  'catalog.tabAll': 'الكل',
  'catalog.tabTop': 'التوب',
  'catalog.tabPopular': 'الأكثر مبيعاً',
  'catalog.tabNew': 'الجديد',
  'catalog.tabStandard': 'الباقات الاقتصادية',
  'cat.top': 'الاختيار الأفضل · Top',
  'cat.popular': 'الأكثر مبيعاً',
  'cat.new': 'إصدار جديد',
  'cat.standard': 'الباقة الاقتصادية',
  'plan.channels': '+{count} قناة',
  'plan.vod': '+{count} VOD',
  'plan.perYear': 'USDT / عام',
  'plan.subscribeNow': 'اشترك الآن',

  'flow.kicker': 'خطوات واضحة وآمنة',
  'flow.title': 'كيف تحصل على اشتراكك في 3 خطوات؟',
  'flow.step1Title': '01. الدفع عبر Binance Pay',
  'flow.step1Desc':
    'عند اختيار الباقة يظهر لك رمز QR ومعرف Binance Pay الخاص بالمنصة لإتمام التحويل خلال ثوانٍ.',
  'flow.step2Title': '02. رفع صورة إثبات الخلاص',
  'flow.step2Desc':
    'أرفق لقطة شاشة التحويل في نافذة التحقق ليتم فحصها وتأكيدها من فريق الإدارة بسرعة.',
  'flow.step3Title': '03. التفعيل والتجديد من حسابك',
  'flow.step3Desc':
    'فور التثبت، افتح حسابك لتجد كود التفعيل، بيانات Xtream وM3U، وعداد الأيام المتبقية مع خيار التجديد.',
  'telegram.title': 'انضم إلى قناة تيليغرام الرسمية للدعم والعروض',
  'telegram.desc':
    'تواصل مباشر مع فريقنا، متابعة فورية للتحديثات، ومساعدة في إعداد التطبيق على شاشتك.',
  'telegram.cta': 'الدخول إلى تيليغرام',

  'footer.copyright': '© {year} {brand} — جميع الاشتراكات السنوية قابلة للتجديد.',
  'footer.clientAccount': 'حساب العميل',
  'footer.adminPanel': 'لوحة تحكم الإدارة',
  'footer.youtube': 'يوتيوب',
  'footer.facebook': 'فيسبوك',

  'support.telegram': 'الدردشة عبر تيليغرام',
  'chat.header': 'الدردشة المباشرة — {brand}',
  'chat.subheader': 'تواصل مباشر مع فريق التفعيل والدعم',
  'chat.welcome':
    'مرحباً بك في {brand}. يمكنك الاستفسار هنا عن الباقات السنوية أو متابعة تفعيل اشتراكك عبر Binance Pay.',
  'chat.you': 'أنت',
  'chat.adminSender': 'إدارة المنصة',
  'chat.namePlaceholder': 'اسمك الكريم (اختياري)',
  'chat.inputPlaceholder': 'اكتب رسالتك هنا...',
  'chat.send': 'إرسال',

  'checkout.renewalLabel': 'تجديد اشتراك سنوي (365 يوم)',
  'checkout.newLabel': 'طلب اشتراك جديد لمدة عام كامل',
  'checkout.step1': '1. الدفع عبر Binance',
  'checkout.step2': '2. رفع صورة التحقق',
  'checkout.step3': '3. التفعيل في حسابك',
  'checkout.authTitle': 'أنشئ حسابك أو سجل الدخول لاستلام كود التفعيل',
  'checkout.authDesc':
    'بعد تأكيد الدفع من الإدارة، سيتم فتح اشتراكك وإرسال الكود وروابط التشغيل مباشرة داخل هذا الحساب.',
  'checkout.subscriberAccountTitle': 'بيانات حساب المشترك (يُفتح تلقائياً عند إرسال الطلب)',
  'checkout.tabRegister': 'حساب عميل جديد',
  'checkout.tabLogin': 'لدي حساب بالفعل',
  'checkout.fullName': 'الاسم الكامل',
  'checkout.phoneOptional': 'رقم الهاتف / تيليغرام (اختياري)',
  'checkout.email': 'البريد الإلكتروني',
  'checkout.password': 'كلمة المرور',
  'checkout.totalDue': 'المطلوب: ${price} USDT / عام',
  'checkout.continuePay': 'المتابعة للدفع',
  'checkout.scanQr': 'امسح الرمز عبر تطبيق Binance',
  'checkout.amountToSend': 'المبلغ المطلوب تحويله',
  'checkout.payIdLabel': 'معرف Binance Pay ID',
  'checkout.copyId': 'نسخ المعرف',
  'checkout.copied': 'تم النسخ',
  'checkout.durationNote': 'مدة الاشتراك: {days} يوماً (سنة كاملة قابلة للتجديد)',
  'checkout.paidNext': 'أتممت التحويل — الانتقال لرفع الإثبات',
  'checkout.verifyTitle': 'مرحلة التحقق من الدفع',
  'checkout.verifyDesc':
    'ارفع لقطة شاشة واضحة لعملية التحويل عبر Binance Pay ليقوم فريق الإدارة بمراجعتها وتفعيل اشتراكك فوراً.',
  'checkout.uploadLabel': 'صورة إثبات الدفع (لقطة شاشة التحويل) *',
  'checkout.uploadPrompt': 'اضغط هنا لاختيار صورة إثبات التحويل',
  'checkout.uploadFormats': 'يدعم صيغ PNG, JPG, WebP',
  'checkout.changeImage': 'اضغط لتغيير الصورة',
  'checkout.txIdLabel': 'معرف المعاملة / Binance Order ID (اختياري)',
  'checkout.noteLabel': 'نوع الجهاز أو ملاحظة (اختياري)',
  'checkout.backToPay': 'رجوع لبيانات الدفع',
  'checkout.submitProof': 'إرسال للتثبت والتفعيل',
  'checkout.submitting': 'جاري إرسال الإثبات...',
  'checkout.doneTitle': 'تم استلام إثبات الدفع بنجاح',
  'checkout.doneDesc':
    'طلبك رقم {order} قيد المراجعة الآن. بعد ما يتم التثبت من صحة الخلاص من قبل الإدارة، انتقل إلى حسابك الشخصي لتجد كود التفعيل وبيانات الاشتراك بالكامل.',
  'checkout.orderNumberLabel': 'رقم الطلب',
  'checkout.selectedPlan': 'الباقة المختارة',
  'checkout.validity': 'المدة والصلاحية',
  'checkout.validityVal': 'عام كامل (365 يوم قابل للتجديد)',
  'checkout.orderStatus': 'حالة الطلب الحالية',
  'checkout.statusPending': 'قيد المراجعة — للتثبت السريع عبر تيليغرام',
  'checkout.telegramFollowupTitle': 'التقط صورة للشاشة وتأكّد مع الإدارة عبر تيليغرام',
  'checkout.telegramFollowupDesc':
    'قم بأخذ لقطة شاشة (Capture) لهذه الصفحة التي تؤكد استلام الطلب رقم {order} وأرسلها للأدمن عبر تيليغرام لتأكيد الدفع بسرعة ومتابعة طلبك.',
  'checkout.telegramFollowupBtn': 'تأكيد الدفع والمتابعة عبر تيليغرام',
  'checkout.goToAccount': 'الذهاب إلى حسابي',
  'checkout.backToStore': 'العودة للمتجر',
  'checkout.accountsQty': 'عدد الحسابات المطلوبة',
  'checkout.unitPriceNote': '${unit} USDT / للحساب الواحد',
  'checkout.promoCodeLabel': 'كود برومو / خصم (اختياري)',
  'checkout.promoPlaceholder': 'أدخل كود البرومو هنا...',
  'checkout.promoApply': 'تطبيق',
  'checkout.promoRemove': 'إزالة',
  'checkout.promoApplied': 'تم تفعيل الكود {code} (خصم {percent}%) · وفرت ${saved} USDT',
  'checkout.subtotalLabel': 'المجموع قبل الخصم ({qty} حسابات)',
  'checkout.accountsSummary': '{qty} حسابات',
  'checkout.promoSummary': 'برومو {code} (-{percent}%)',

  'promo.cardBadge': 'عرض خاص',
  'promo.cardTitle': 'أكواد برومو مفعّلة الآن',
  'promo.cardDesc': 'استخدم أي كود أسفله عند الدفع عبر Binance Pay للحصول على خصم فوري.',
  'promo.discountTag': 'خصم {percent}%',
  'promo.copyCode': 'نسخ',
  'promo.minimize': 'تصغير',
  'promo.expand': 'عرض',
  'promo.close': 'إغلاق',

  'portal.backToStore': 'العودة للمتجر',
  'portal.title': '{brand} · حسابي',
  'portal.logout': 'تسجيل الخروج',
  'portal.kicker': 'لوحة العميل الشخصية',
  'portal.welcome': 'مرحباً، {name}',
  'portal.subtitle':
    'تنقّل بين طلباتك المرسلة، اشتراكاتك المفعّلة مع الكرونوماتر المباشر، طلب اشتراك جديد، أو مراسلة الإدارة للدعم.',
  'portal.activeCount': 'المفعّلة',
  'portal.pendingCount': 'قيد التحقق',
  'portal.totalOrders': 'إجمالي الطلبات',
  'portal.tabOrders': '01. الطلبات المرسلة',
  'portal.tabActive': '02. الاشتراكات المفعّلة والكرونوماتر',
  'portal.tabNew': '03. طلب اشتراك جديد',
  'portal.tabSupport': '04. الدعم والمشاكل',
  'portal.activeHeading': 'الاشتراكات المفعّلة وتفاصيل الأيام',
  'portal.refresh': 'تحديث الحالة',
  'portal.loading': 'جاري تحميل اشتراكاتك...',
  'portal.emptyTitle': 'لا توجد اشتراكات مفعّلة بعد',
  'portal.emptyDesc':
    'بمجرد إتمام الدفع عبر Binance Pay ومراجعة صورة الإثبات من الإدارة، سيظهر كود التفعيل والكرونوماتر المباشر هنا.',
  'portal.activeTag': 'مفعّل · رقم الطلب {order}',
  'portal.renewBtn': 'تجديد عام (+365 يوم)',
  'portal.chronoTitle': 'كرونوماتر الصلاحية المباشر',
  'portal.chronoLiveBadge': 'نشط ومفعّل الآن',
  'portal.chronoDays': 'يوم',
  'portal.chronoHours': 'ساعة',
  'portal.chronoMinutes': 'دقيقة',
  'portal.chronoSeconds': 'ثانية',
  'portal.activatedOn': 'تاريخ التفعيل: {date}',
  'portal.dailyTracker': 'متابعة الاشتراك باليوم',
  'portal.daysRemaining': 'متبقي {days} يوم من أصل {total}',
  'portal.daysUsed': 'المستهلك: {days} يوم',
  'portal.expiresOn': 'تاريخ الانتهاء: {date}',
  'portal.credentialsHeading': 'بيانات التفعيل والتشغيل',
  'portal.credCode': 'كود التفعيل (Code)',
  'portal.credHost': 'رابط السيرفر (Host)',
  'portal.credUser': 'اسم المستخدم (User)',
  'portal.credPass': 'كلمة المرور (Pass)',
  'portal.credM3u': 'رابط M3U المباشر',
  'portal.copy': 'نسخ',
  'portal.pendingHeading': 'الطلبات المرسلة وحالة التحقق من الدفع',
  'portal.ordersEmptyTitle': 'لا توجد طلبات مرسلة بعد',
  'portal.ordersEmptyDesc':
    'اختر باقة اشتراك سنوية وأكمل الدفع عبر Binance Pay لتظهر حالة طلبك ومتابعته هنا.',
  'portal.ordersGoNew': 'طلب اشتراك جديد لمدة عام',
  'portal.statusPendingLabel': 'قيد التحقق من الدفع',
  'portal.statusActiveLabel': 'مفعّل',
  'portal.statusRejectedLabel': 'مرفوض',
  'portal.confirmOnTelegram': 'تأكيد عبر تيليغرام',
  'portal.newSubHeading': 'طلب اشتراك جديد لمدة عام',
  'portal.newSubDesc':
    'اختر الباقة السنوية المناسبة وأكمل خطوات الدفع عبر Binance Pay ورفع إثبات التحويل ليتم تفعيلها في حسابك.',
  'portal.viewAllInStore': 'عرض كل التفاصيل في المتجر',
  'portal.supportTitle': 'قسم المشاكل والدعم الفني',
  'portal.supportDesc':
    'هل لديك أي مشكلة في التشغيل، القنوات، أو كود التفعيل؟ تواصل مباشرة مع الإدارة عبر الشات هنا.',
  'portal.supportEmpty':
    'ابدأ المحادثة مع الإدارة واشرح مشكلتك أو استفسارك وسيرد عليك الفريق مباشرة هنا.',
  'portal.supportPlaceholder': 'اشرح مشكلتك أو اكتب رسالتك للإدارة هنا...',

  'auth.adminSetupTitle': 'إعداد حساب الإدارة لأول مرة',
  'auth.adminLoginTitle': 'تسجيل دخول الإدارة',
  'auth.clientTitle': 'حساب العميل',
  'auth.signInTab': 'تسجيل الدخول',
  'auth.registerTab': 'حساب جديد',
  'auth.registerTitle': 'إنشاء حساب جديد',
  'auth.adminSetupNote':
    'لم يتم إعداد حساب الإدارة بعد. أنشئ بريدك وكلمة مرورك الخاصة الآن لتولي إدارة المنصة والتحقق من مدفوعات Binance.',
  'auth.purchaseOnlyNote':
    'قم بإنشاء حساب جديد أو تسجيل الدخول لطلب اشتراك.',
  'auth.nameLabel': 'الاسم الكامل',
  'auth.namePlaceholder': 'أحمد محمد',
  'auth.phoneLabel': 'رقم الهاتف',
  'auth.optional': 'اختياري',
  'auth.passwordHint': 'على الأقل 6 أحرف',
  'auth.adminSetupBtn': 'إنشاء حساب المدير',
  'auth.adminLoginBtn': 'دخول لوحة الإدارة',
  'auth.createAccountBtn': 'إنشاء الحساب',
  'auth.registerBtn': 'إنشاء حساب جديد',
  'auth.signInBtn': 'تسجيل الدخول',
  'auth.registerSuccess': 'تم إنشاء الحساب بنجاح! يمكنك الآن طلب اشتراك.',
  'auth.processing': 'جاري المعالجة...',
  'auth.purchaseOnlyNote':
    'يتم فتح حساب العميل حصرياً عند شراء باقة اشتراك وإتمام الدفع.',
  'auth.nameLabel': 'الاسم',
  'auth.adminSetupBtn': 'تعيين حساب الإدارة والدخول',
  'auth.adminLoginBtn': 'دخول لوحة الإدارة',
  'auth.createAccountBtn': 'إنشاء الحساب',
  'auth.signInBtn': 'تسجيل الدخول',
  'auth.processing': 'جاري المعالجة...',

  // Admin Console
  // اسم لوحة الإدارة كما يظهر في العنوان
  'admin.console': 'لوحة الإدارة',
  // زر للانتقال لصفحة المتجر العامة
  'admin.store': 'المتجر',
  // زر تسجيل الخروج من لوحة الإدارة
  'admin.signOut': 'خروج من الإدارة',
  // بادئة مسار التنقل في لوحة الإدارة
  'admin.breadcrumbPrefix': 'الإدارة',
  // زر تحديث البيانات يدوياً
  'admin.refreshData': 'تحديث البيانات',
  // نص التحميل أثناء جلب البيانات
  'admin.loading': 'جاري تحميل لوحة التحكم...',

  // --- شريط التنقل الجانبي ---
  // قسم الإحصائيات والزوار
  'admin.navOverview': '01. الإحصائيات والزوار',
  // قسم إدارة الباقات
  'admin.navPlans': '02. إدارة الاشتراكات',
  // قسم مراجعة الطلبات والمدفوعات
  'admin.navOrders': '03. التحقق من المدفوعات',
  // قسم الدردشة مع الحرفاء
  'admin.navChats': '04. شات المشاكل والدعم',
  // قسم أكواد البرومو
  'admin.navPromos': '05. أكواد البرومو واللافتة',
  // قسم الإعدادات العامة
  'admin.navSettings': '06. إعدادات Binance وتيليغرام',

  // --- صفحة الإحصائيات ---
  // عنوان صفحة الإحصائيات
  'admin.overviewTitle': 'مؤشرات الزوار والمبيعات',
  // وصف مختصر لما تعرضه الصفحة
  'admin.overviewDesc':
    'تتبع فوري لعدد الزوار (باليوم والشهر والعام) وحالة الاشتراكات المباعة وقيد الانتظار والمفعّلة.',
  // عدد زوار اليوم الحالي
  'admin.visitorsToday': 'زوار اليوم',
  // عدد زوار الشهر الحالي
  'admin.visitorsMonth': 'زوار هذا الشهر',
  // عدد زوار السنة الحالية
  'admin.visitorsYear': 'زوار هذا العام',
  // إجمالي المداخيل بالدولار USDT
  'admin.totalRevenue': 'إجمالي المداخيل (USDT)',
  // إجمالي الاشتراكات المباعة
  'admin.totalSold': 'الاشتراكات المباعة (الإجمالي)',
  // عدد الطلبات المؤكدة والمفعّلة
  'admin.confirmed': 'تم تأكيدها',
  // عدد الطلبات التي تنتظر التحقق من الدفع
  'admin.pendingVerification': 'قيد الانتظار (تنتظر التحقق)',
  // زر للانتقال مباشرة إلى مراجعة الطلبات المعلقة
  'admin.reviewNow': 'مراجعة الآن',
  // عدد الاشتراكات النشطة حالياً
  'admin.activeSubscriptions': 'الاشتراكات المفعّلة (Active)',
  // نص يظهر عند وجود اشتراكات نشطة الآن
  'admin.liveNow': 'نشطة الآن',
  // عنوان مخطط حركة الزوار اليومية
  'admin.dailyVisitorsTitle': 'حركة الزوار اليومية (آخر 14 يوماً)',
  // أعلى عدد زوار في يوم واحد، {count} يُستبدل بالرقم
  'admin.peak': 'الذروة: {count}',
  // عنوان ملخص الزيارات الشهرية
  'admin.monthlySummaryTitle': 'ملخص الزيارات الشهرية',
  // عدد الزيارات، {count} يُستبدل بالرقم
  'admin.visitsCount': '{count} زيارة',

  // --- صفحة إدارة الباقات ---
  // عنوان صفحة الباقات
  'admin.plansTitle': 'إدارة باقات الاشتراكات',
  // وصف مختصر لصفحة الباقات
  'admin.plansDesc':
    'أضف أو عدّل الباقات وحدد تصنيفها (التوب بالكبير، الأكثر مبيعاً، الجديد، الاقتصادية).',
  // زر إضافة باقة جديدة
  'admin.addNewPlan': 'إضافة اشتراك جديد',
  // عنوان عمود اسم الباقة في الجدول
  'admin.colPlan': 'الباقة',
  // عنوان عمود التصنيف في الجدول
  'admin.colCategory': 'التصنيف',
  // عنوان عمود السعر في الجدول
  'admin.colPrice': 'السعر',
  // عنوان عمود عدد القنوات والأفلام معاً
  'admin.colChannelsVod': 'القنوات / VOD',
  // عنوان عمود عدد المبيعات
  'admin.colSales': 'المبيعات',
  // عنوان عمود حالة الباقة (ظاهرة أو مخفية)
  'admin.colStatus': 'الحالة',
  // عنوان عمود أزرار الإجراءات (تعديل، حذف)
  'admin.colActions': 'إجراءات',
  // زر حذف الباقة
  'admin.deletePlan': 'حذف الباقة',
  // رسالة تأكيد حذف الباقة
  'admin.deletePlanConfirm': 'هل أنت متأكد من حذف الاشتراك "{title}"؟\n\nسيتم حذفه نهائياً من قاعدة البيانات ولن يظهر في المتجر.',
  // حالة الباقة: ظاهرة للزوار في المتجر
  'admin.visible': 'معروض',
  // حالة الباقة: مخفية عن الزوار في المتجر
  'admin.hidden': 'مخفي',

  // --- صفحة الطلبات والمدفوعات ---
  // عنوان صفحة مراجعة الطلبات
  'admin.ordersTitle': 'مراجعة إثباتات الدفع وتفعيل الحسابات',
  // وصف مختصر لصفحة الطلبات
  'admin.ordersDesc':
    'افحص لقطة شاشة الدفع المرسلة من الحريف، ثم أدخل كود التفعيل وبيانات التشغيل لتفعيل الاشتراك لمدة عام.',
  // فلتر لعرض جميع الطلبات
  'admin.filterAll': 'الكل',
  // فلتر لعرض الطلبات قيد الانتظار فقط
  'admin.filterPending': 'قيد الانتظار',
  // فلتر لعرض الطلبات المفعّلة فقط
  'admin.filterActive': 'مفعّل',
  // فلتر لعرض الطلبات المرفوضة فقط
  'admin.filterRejected': 'مرفوض',
  // رسالة تظهر عندما لا توجد طلبات في الفلتر المحدد
  'admin.noOrdersFilter': 'لا توجد طلبات ضمن هذا التصنيف حالياً.',
  // عنوان عمود رقم الطلب
  'admin.colOrderNum': 'رقم الطلب',
  // عنوان عمود اسم الحريف
  'admin.colCustomer': 'الحريف',
  // عنوان عمود المبلغ المدفوع
  'admin.colAmount': 'المبلغ',
  // عنوان عمود معرف معاملة Binance
  'admin.colTxId': 'معرف Binance',
  // عنوان عمود زر التحقق من الدفع
  'admin.colVerify': 'التحقق',
  // علامة صغيرة تظهر عند الطلبات التي هي تجديد لاشتراك سابق
  'admin.renewalTag': '(تجديد)',
  // زر فتح نافذة فحص الطلب وتفعيله
  'admin.inspectActivate': 'فحص وتفعيل',
  // زر عرض تفاصيل الطلب
  'admin.details': 'عرض التفاصيل',

  // --- صفحة الدعم والمحادثات ---
  // عنوان صفحة المحادثات مع الحرفاء
  'admin.chatsTitle': 'صندوق الدعم ومشاكل الحرفاء',
  // وصف مختصر لصفحة الدعم
  'admin.chatsDesc':
    'الرد المباشر على رسائل ومشاكل الحرفاء المرسلة من قسم الدعم في حساباتهم الشخصية.',
  // رسالة تظهر عندما لا توجد محادثات بعد
  'admin.noChats': 'لا توجد محادثات بعد.',
  // إشعار يظهر عندما يبدأ حريف محادثة جديدة
  'admin.startedNewChat': 'بدء محادثة جديدة',
  // نص تلميح يطلب من الأدمن اختيار محادثة من القائمة
  'admin.selectChatPrompt': 'اختر محادثة من القائمة لعرضها والرد عليها.',
  // اسم يظهر للزوار غير المسجلين في المحادثة
  'admin.websiteVisitor': 'زائر عبر الموقع',
  // اسم الأدمن في المحادثة
  'admin.youAdmin': 'أنت (الإدارة)',
  // placeholder لحقل كتابة الرد في المحادثة
  'admin.replyPlaceholder': 'اكتب ردك للحريف هنا...',

  // --- صفحة الإعدادات ---
  // عنوان صفحة الإعدادات
  'admin.settingsTitle': 'إعدادات الدفع عبر Binance Pay وتيليغرام',
  // وصف مختصر لصفحة الإعدادات
  'admin.settingsDesc':
    'تحديث معرف Binance Pay، رمز QR المخصص، ورابط قناة تيليغرام الظاهرة في الموقع.',

  // -- إعدادات الحساب --
  // عنوان قسم تعديل بيانات حساب الأدمن
  'admin.accountSettingsTitle': 'إعدادات حساب الأدمن',
  // وصف مختصر لقسم إعدادات الحساب
  'admin.accountSettingsDesc': 'تعديل بيانات حساب الأدمن (الاسم، البريد، كلمة المرور)',
  // label حقل اسم الأدمن
  'admin.accountNameLabel': 'اسم الأدمن',
  // label حقل البريد الإلكتروني
  'admin.accountEmailLabel': 'البريد الإلكتروني',
  // label حقل كلمة المرور الحالية (مطلوبة للتحقق)
  'admin.accountCurrentPasswordLabel': 'كلمة المرور الحالية',
  // label حقل كلمة المرور الجديدة
  'admin.accountNewPasswordLabel': 'كلمة المرور الجديدة',
  // placeholder حقل كلمة المرور الجديدة
  'admin.accountNewPasswordPlaceholder': 'اتركها فارغة إذا لم تريد تغييرها',
  // زر حفظ تعديلات الحساب
  'admin.accountUpdateBtn': 'تحديث بيانات الحساب',
  // نص يظهر أثناء حفظ تعديلات الحساب
  'admin.accountUpdating': 'جاري التحديث...',
  // رسالة نجاح تحديث الحساب
  'admin.accountUpdateSuccess': 'تم تحديث الحساب بنجاح',
  // رسالة فشل تحديث الحساب
  'admin.accountUpdateError': 'فشل تحديث الحساب',

  // -- إعدادات المنصة --
  // label حقل اسم المنصة (Brand)
  'admin.brandNameLabel': 'اسم المنصة',
  // label حقل ملاحظة الدفع التي تظهر للحرفاء
  'admin.paymentNoteLabel': 'ملاحظة وتعليمات التحويل للحرفاء',
  // label حقل رابط قناة تيليغرام
  'admin.telegramUrlLabel': 'رابط تيليغرام الرسمي (Telegram URL)',
  // label حقل رابط قناة يوتيوب
  'admin.youtubeUrlLabel': 'رابط قناة يوتيوب (YouTube URL)',
  // label حقل رابط صفحة فيسبوك
  'admin.facebookUrlLabel': 'رابط صفحة فيسبوك (Facebook URL)',
  // label حقل بريد الدعم الفني
  'admin.supportEmailLabel': 'بريد الدعم الفني',
  // زر حفظ جميع الإعدادات
  'admin.saveSettings': 'حفظ جميع الإعدادات',
  // نص يظهر أثناء الحفظ
  'admin.saving': 'جاري الحفظ...',
  // عنوان معاينة رمز QR الحالي لـ Binance
  'admin.qrPreview': 'معاينة رمز QR الحالي',
  // زر رفع صورة QR مخصصة
  'admin.uploadQr': 'رفع صورة QR خاصة',
  // زر استخدام QR التلقائي المولّد من معرف Binance
  'admin.useGeneratedQr': 'استخدام التلقائي',

  // --- نافذة مراجعة وتفعيل الطلب ---
  // عنوان فرعي لنافذة التحقق من الدفع
  'admin.modalVerifySubtitle': 'مراجعة الدفع والتفعيل',
  // ترويسة النافذة، {order} رقم الطلب و{plan} اسم الباقة
  'admin.modalOrderHeader': 'طلب {order} — {plan}',
  // عنوان قسم صورة إثبات الدفع المرسلة من الحريف
  'admin.uploadedScreenshot': 'صورة إثبات الدفع المرسلة',
  // label اسم الحريف في النافذة
  'admin.customerLabel': 'الحريف:',
  // label البريد الإلكتروني للحريف
  'admin.emailLabel': 'البريد:',
  // label المبلغ المدفوع
  'admin.amountLabel': 'المبلغ:',
  // label معرف معاملة Binance
  'admin.txIdShort': 'معرف Binance:',
  // label ملاحظة الحريف المرفقة مع الطلب
  'admin.customerNoteLabel': 'ملاحظة الحريف:',
  // عنوان قسم بيانات التفعيل التي سترسل للحريف
  'admin.credsDeliveredTitle': 'بيانات التفعيل المرسلة لحساب الحريف (365 يوماً)',
  // ملاحظة توضح أن رابط M3U يتولد تلقائياً إذا تُرك فارغاً
  'admin.m3uAutoNote': 'رابط M3U (يتم توليده تلقائياً إذا ترك فارغاً)',
  // label حقل ملاحظة الأدمن (أو سبب الرفض)
  'admin.adminNoteLabel': 'ملاحظة الإدارة (أو سبب الرفض)',
  // زر تأكيد الدفع وتفعيل الاشتراك
  'admin.confirmActivateBtn': 'تأكيد الدفع وتفعيل الاشتراك',
  // زر رفض الطلب
  'admin.rejectOrderBtn': 'رفض الطلب',

  // --- نموذج إضافة / تعديل باقة ---
  // عنوان نافذة تعديل باقة موجودة
  'admin.editPlanTitle': 'تعديل الباقة',
  // عنوان نافذة إضافة باقة جديدة
  'admin.newPlanTitle': 'إضافة باقة اشتراك جديدة',
  // label حقل اسم الباقة
  'admin.planTitleLabel': 'اسم الاشتراك',
  // label قائمة اختيار تصنيف الباقة (Top، Popular، New، Standard)
  'admin.storeCategoryLabel': 'التصنيف في المتجر',
  // label حقل الوصف المختصر الذي يظهر تحت اسم الباقة في المتجر
  'admin.shortSubtitleLabel': 'الوصف المختصر',
  // placeholder حقل الوصف المختصر
  'admin.subtitlePlaceholder': 'أدخل وصفاً مختصراً...',
  // label حقل سعر الباقة بالدولار USDT
  'admin.priceUsdtLabel': 'السعر (USDT)',
  // label حقل مدة الاشتراك بالأيام (عادةً 365)
  'admin.durationDaysLabel': 'المدة (يوم)',
  // label حقل ترتيب ظهور الباقة في المتجر (رقم أصغر = يظهر أولاً)
  'admin.displayOrderLabel': 'ترتيب العرض',
  // label حقل عدد القنوات المتاحة في الباقة
  'admin.channelsCountLabel': 'عدد القنوات',
  // label حقل عدد الأفلام والمسلسلات (VOD)
  'admin.vodCountLabel': 'الأفلام والمسلسلات',
  // label حقل جودة البث (مثلاً: 4K، FHD)
  'admin.qualityLabel': 'الجودة',
  // label حقل عدد الأجهزة المسموح باستخدامها في نفس الوقت
  'admin.devicesLabel': 'عدد الأجهزة',
  // label حقل المميزات، كل ميزة في سطر جديد
  'admin.featuresLabel': 'المميزات (كل ميزة في سطر)',
  // placeholder منطقة كتابة المميزات
  'admin.featuresPlaceholder': 'كل ميزة في سطر جديد...',
  // تلميح يوضح للأدمن كيف تُعرض المميزات
  'admin.featuresHint': 'كل سطر سيظهر كميزة منفصلة',
  // checkbox لتفعيل الباقة وعرضها للزوار في المتجر
  'admin.activeVisibleCheck': 'تفعيل وعرض الباقة للزوار في المتجر',

  // -- عناوين أقسام نموذج الباقة --
  // قسم المعلومات الأساسية (الاسم، التصنيف، الوصف)
  'admin.planInfoSection': 'معلومات الباقة',
  // قسم السعر والمدة
  'admin.pricingSection': 'التسعير والمدة',
  // قسم المحتوى (القنوات، VOD)
  'admin.contentSection': 'المحتوى',
  // قسم المواصفات التقنية (الجودة، عدد الأجهزة)
  'admin.technicalSection': 'المواصفات التقنية',
  // قسم صورة الباقة
  'admin.imageSection': 'صورة الباقة',
  // قسم المميزات والفوائد
  'admin.featuresSection': 'المميزات والفوائد',
  // قسم حالة الظهور (مفعّل أو مخفي)
  'admin.visibilitySection': 'حالة الظهور',

  // -- أزرار رفع الصورة --
  // label منطقة رفع الصورة
  'admin.uploadImageLabel': 'رفع صورة جديدة',
  // نص داخل منطقة الرفع يدعو للنقر
  'admin.clickToUpload': 'اضغط للرفع',
  // نص الحجم الأقصى للملف
  'admin.maxSize': 'الحد الأقصى',
  // عنوان معاينة الصورة المختارة
  'admin.imagePreview': 'معاينة',

  // -- أزرار النموذج --
  // زر إلغاء وإغلاق النافذة
  'admin.cancel': 'إلغاء',
  // زر حفظ الباقة
  'admin.savePlan': 'حفظ الباقة',

  // --- صفحة البرومو ---
  // عنوان صفحة أكواد البرومو
  'admin.promosTitle': 'أكواد البرومو ولافتة المتجر الخارجية',
  // وصف مختصر لصفحة البرومو
  'admin.promosDesc':
    'أنشئ أكواد خصم بالنسبة المئوية وتحكّم في إظهار أو إخفاء البطاقة الخارجية لأكواد البرومو في واجهة المتجر.',
  // عنوان قسم التحكم في البطاقة الخارجية للبرومو في المتجر
  'admin.promoBannerControlTitle': 'حالة بطاقة البرومو الخارجية في المتجر',
  // حالة البطاقة: ظاهرة في المتجر
  'admin.promoBannerVisible': 'ظاهرة في المتجر (طالما يوجد كود برومو واحد مفعّل على الأقل)',
  // حالة البطاقة: مخفية عن المتجر
  'admin.promoBannerHidden': 'مخفية عن المتجر حالياً',
  // زر إظهار بطاقة البرومو في المتجر
  'admin.promoBannerToggleOn': 'إظهار البطاقة',
  // زر إخفاء بطاقة البرومو من المتجر
  'admin.promoBannerToggleOff': 'إخفاء البطاقة',
  // label حقل عنوان بطاقة البرومو الظاهرة في المتجر
  'admin.promoBannerCustomTitle': 'عنوان البطاقة (اختياري)',
  // placeholder حقل عنوان البطاقة
  'admin.promoBannerCustomPlaceholder': 'مثال: عرض خاص · خصم يصل إلى 25%',
  // زر حفظ إعدادات البطاقة
  'admin.promoBannerSaveBtn': 'حفظ إعدادات اللافتة',
  // عنوان قسم إنشاء كود برومو جديد
  'admin.promoCreateTitle': 'إنشاء كود برومو جديد',
  // label حقل نص كود البرومو
  'admin.promoCodeInputLabel': 'كود البرومو',
  // label حقل نسبة الخصم بالمئة
  'admin.promoPercentLabel': 'نسبة الخصم (%)',
  // checkbox لتفعيل الكود مباشرة عند الإنشاء
  'admin.promoActiveCheck': 'تفعيل الكود مباشرة',
  // زر إنشاء الكود
  'admin.promoCreateBtn': 'إنشاء الكود',
  // عنوان عمود الكود في جدول البرومو
  'admin.promoColCode': 'الكود',
  // عنوان عمود نسبة الخصم
  'admin.promoColDiscount': 'الخصم',
  // عنوان عمود عدد مرات الاستخدام
  'admin.promoColUses': 'الاستخدامات',
  // عنوان عمود حالة الكود (مفعّل أو معطّل)
  'admin.promoColStatus': 'الحالة',
  // حالة الكود: مفعّل ويعمل
  'admin.promoStatusActive': 'مفعّل',
  // حالة الكود: معطّل ولا يعمل
  'admin.promoStatusDisabled': 'معطّل',
  // رسالة تظهر عندما لا توجد أكواد برومو بعد
  'admin.promoEmpty': 'لم تقم بإنشاء أي كود برومو بعد.',
  // زر نشر كود البرومو على البانر الإشهاري
  'admin.promoPublishBtn': 'نشر',
  // tooltip زر النشر
  'admin.promoPublishTitle': 'نشر على البانر',
  // رسالة نجاح النشر
  'admin.promoPublishedSuccess': 'تم النشر على البانر!',
  // رسالة تأكيد حذف كود البرومو
  'admin.confirmDeletePromo': 'هل تريد حذف كود البرومو هذا؟ لا يمكن التراجع عن هذا الإجراء.',

  // --- تفعيل الحسابات ---
  // label رقم الحساب من إجمالي الحسابات، {index} و{total} يُستبدلان بالأرقام
  'admin.accountSlotLabel': 'الحساب رقم {index} من {total}',
  // زر توليد بيانات تلقائية لكل الحسابات، {qty} يُستبدل بعدد الحسابات
  'admin.autoFillAllAccounts': 'توليد بيانات تلقائية لكل {qty} حسابات',
  'portal.accountNumbered': 'الحساب رقم {index} من {total}',
};

// Comprehensive ISO-639-1 list of world languages (130+ languages)
const WORLD_LANG_CODES = [
  'en', 'ar', 'fr', 'es', 'de', 'it', 'pt', 'tr', 'ru', 'zh', 'ja', 'ko',
  'hi', 'ur', 'bn', 'id', 'ms', 'vi', 'th', 'fa', 'he', 'nl', 'pl', 'uk',
  'ro', 'el', 'sv', 'no', 'da', 'fi', 'cs', 'sk', 'hu', 'bg', 'hr', 'sr',
  'sl', 'et', 'lv', 'lt', 'ka', 'hy', 'az', 'kk', 'uz', 'tg', 'ky', 'tk',
  'mn', 'ne', 'si', 'my', 'km', 'lo', 'tl', 'sw', 'am', 'ha', 'yo', 'ig',
  'zu', 'xh', 'af', 'so', 'om', 'ti', 'rw', 'mg', 'ny', 'sn', 'st', 'tn',
  'sq', 'mk', 'bs', 'is', 'ga', 'cy', 'gd', 'mt', 'eu', 'ca', 'gl', 'eo',
  'la', 'ps', 'sd', 'ku', 'ug', 'pa', 'gu', 'mr', 'ta', 'te', 'kn', 'ml',
  'or', 'as', 'sa', 'bo', 'dz', 'jv', 'su', 'ceb', 'ht', 'mi', 'sm', 'to',
  'fj', 'haw', 'gn', 'qu', 'ay', 'kl', 'lb', 'fy', 'be', 'yi',
];

const RTL_CODES = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'ku', 'sd', 'ug', 'dv', 'yi']);

export function getWorldLanguagesList(): WorldLanguageOption[] {
  let enNames: Intl.DisplayNames | null = null;
  try {
    enNames = new Intl.DisplayNames(['en'], { type: 'language' });
  } catch {
    enNames = null;
  }

  return WORLD_LANG_CODES.map((code) => {
    const englishName = enNames?.of(code) || code.toUpperCase();
    let nativeName = englishName;
    try {
      const nativeDisp = new Intl.DisplayNames([code], { type: 'language' });
      nativeName = nativeDisp.of(code) || englishName;
    } catch {
      nativeName = englishName;
    }
    return {
      code,
      name: englishName,
      nativeName,
      rtl: RTL_CODES.has(code),
    };
  });
}
