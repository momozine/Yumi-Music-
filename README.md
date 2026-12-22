# Yumi Music Player (v1.6.0)

## خطوات التشغيل والبناء للأندرويد (Capacitor):
1. تثبيت الحزم:
   ```bash
   npm install
   ```
2. بناء ملفات الويب:
   ```bash
   npm run build
   ```
3. إضافة منصة أندرويد وتوليد الأيقونات وشاشة البداية:
   ```bash
   npx cap add android
   npm run assets:generate
   ```
4. تأكد من تثبيت الحزم عبر `npm install` (ومنها إضافة Foreground Service الموجودة في package.json).\n5. نسخ إعدادات الخلفية من مجلد `android-templates/` إلى مشروع أندرويد:
   - انسخ الصلاحيات من `AndroidManifest-permissions.xml` إلى `android/app/src/main/AndroidManifest.xml`.
   - استبدل محتوى `android/app/src/main/java/com/yumi/musicplayer/MainActivity.java` بمحتوى `MainActivity-background.java`.
6. المزامنة وفتح Android Studio لتصدير APK:
   ```bash
   npx cap sync
   npx cap open android
   ```

## ملاحظات التشغيل في الخلفية
- التشغيل المستمر يعتمد على بناء Android الأصلي وتفعيل Foreground Service وصلاحيات الإشعارات/تشغيل الوسائط، وليس على معاينة المتصفح.
- بعض الشركات المصنّعة توقف التطبيقات بسبب تحسين البطارية؛ اسمح للتطبيق بالعمل في الخلفية وأوقف تحسين البطارية له من إعدادات الهاتف.
- تشغيل فيديو YouTube داخل WebView ليس مضمون الاستمرار بعد إطفاء الشاشة؛ استخدم مصدر الصوت المباشر (وضع audio) للاستقرار الأفضل.
- لا يمكن ضمان استمرار التشغيل بعد إغلاق التطبيق قسرياً من شاشة التطبيقات الحديثة أو إيقافه يدوياً.
