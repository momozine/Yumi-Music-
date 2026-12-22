import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const androidDir = path.join(root, 'android');
const templatesDir = path.join(root, 'android-templates');
const javaDir = path.join(androidDir, 'app/src/main/java/com/yumi/musicplayer');
const manifestPath = path.join(androidDir, 'app/src/main/AndroidManifest.xml');

function run(command, args) {
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (!fs.existsSync(templatesDir)) {
  throw new Error('android-templates folder was not found. Run this command from the Yumi Music project.');
}

if (!fs.existsSync(androidDir)) {
  console.log('Android project not found. Generating it with Capacitor...');
  run(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['cap', 'add', 'android']);
}

if (!fs.existsSync(manifestPath)) {
  throw new Error('AndroidManifest.xml was not generated. Check that @capacitor/android is installed.');
}

fs.mkdirSync(javaDir, { recursive: true });
for (const file of ['YumiMediaSessionPlugin.java', 'YumiMediaSessionService.java']) {
  fs.copyFileSync(path.join(templatesDir, file), path.join(javaDir, file));
}
fs.copyFileSync(path.join(templatesDir, 'MainActivity-background.java'), path.join(javaDir, 'MainActivity.java'));

let manifest = fs.readFileSync(manifestPath, 'utf8');
const permissions = [
  'android.permission.INTERNET',
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.FOREGROUND_SERVICE',
  'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK',
  'android.permission.WAKE_LOCK'
];
for (const permission of permissions) {
  if (!manifest.includes('android:name="' + permission + '"')) {
    manifest = manifest.replace(/<application\b/, '    <uses-permission android:name="' + permission + '" />\n    <application');
  }
}

if (!manifest.includes('com.yumi.musicplayer.YumiMediaSessionService')) {
  const service = '        <service\n' +
    '            android:name="com.yumi.musicplayer.YumiMediaSessionService"\n' +
    '            android:exported="false"\n' +
    '            android:foregroundServiceType="mediaPlayback" />\n    ';
  manifest = manifest.replace(/<\/application>/, service + '</application>');
}

fs.writeFileSync(manifestPath, manifest);
\n// Media3 ExoPlayer is used by the native foreground service (Android 5.0+).\nconst appGradlePath = path.join(androidDir, 'app/build.gradle');\nif (fs.existsSync(appGradlePath)) {\n  let gradle = fs.readFileSync(appGradlePath, 'utf8');\n  if (!gradle.includes('androidx.media3:media3-exoplayer')) {\n    const media3 = \\`\\n\\ndependencies {\\n    implementation "androidx.media3:media3-exoplayer:1.11.1"\\n}\\n\\`;\n    gradle += media3;\n    fs.writeFileSync(appGradlePath, gradle);\n  }\n}\n\nconsole.log('Yumi Music Android Media3 background playback has been integrated.');
console.log('Next run: npx cap sync android');
