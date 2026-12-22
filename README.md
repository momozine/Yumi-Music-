# Yumi Music Player (v1.6.0)

## بناء نسخة Android مع التشغيل في الخلفية وشاشة القفل

1. تثبيت الحزم وبناء ملفات التطبيق:
   ```bash
   npm install
   npm run build
   npx cap add android
   npm run assets:generate
   ```

2. انسخ ملفات Java التالية إلى:
   `android/app/src/main/java/com/yumi/musicplayer/`
   - `android-templates/MainActivity-background.java` إلى `MainActivity.java`
   - `android-templates/YumiMediaSessionPlugin.java`
   - `android-templates/YumiMediaSessionService.java`

3. افتح `android/app/src/main/AndroidManifest.xml`:
   - أضف الصلاحيات الموجودة في `android-templates/AndroidManifest-permissions.xml` داخل `<manifest>`.
   - أضف تعريف الخدمة الموجود في الملف نفسه داخل `<application>`.

4. نفّذ المزامنة وافتح Android Studio:
   ```bash
   npx cap sync android
   npx cap open android
   ```
   ثم ابنِ APK جديداً وثبّته على الهاتف.

## ما الذي يقدمه دعم شاشة القفل؟
- جلسة وسائط Android أصلية وبيانات اسم الأغنية والفنان.
- إشعار تشغيل وسائط بأزرار السابق والتشغيل/الإيقاف والتالي.
- تمرير أوامر شاشة القفل إلى مشغل Yumi داخل التطبيق.
- صورة الغلاف تُحمّل من رابط صورة الأغنية عند توفره.

## ملاحظات مهمة
- التشغيل في الخلفية مخصص لمصادر الصوت المباشرة (audio) والملفات المحلية. عند الانتقال للخلفية، يتوقف مسار YouTube الاحتياطي لأنه غير مضمون على شاشة القفل.
- اسمح بإشعارات Yumi Music من إعدادات الهاتف؛ أندرويد 13 وما بعده قد يتطلب إذن الإشعارات.
- إذا أوقف الهاتف التطبيق بسبب إدارة البطارية، اسمح له بالعمل في الخلفية وأوقف تحسين البطارية له.
- إغلاق التطبيق قسرياً أو اختيار Force stop قد يوقف التشغيل، ولا يمكن ضمان استعادته في هذه الحالة.
