import { cpSync, readFileSync, writeFileSync } from 'node:fs';

const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const [major, minor, patch] = version.split('.').map(Number);
const versionCode = major * 10000 + minor * 100 + patch;
const gradlePath = 'android/app/build.gradle';
const gradle = readFileSync(gradlePath, 'utf8')
    .replace(/versionCode \d+/, `versionCode ${versionCode}`)
    .replace(/versionName "[^"]+"/, `versionName "${version}"`);

cpSync('resources/android/res', 'android/app/src/main/res', { recursive: true });
writeFileSync(gradlePath, gradle);

// Capacitor requests these at runtime when the player turns on voice chat.
const manifestPath = 'android/app/src/main/AndroidManifest.xml';
let manifest = readFileSync(manifestPath, 'utf8');
for (const permission of ['RECORD_AUDIO', 'MODIFY_AUDIO_SETTINGS']) {
    const name = 'android.permission.' + permission;
    if (!manifest.includes(name)) {
        manifest = manifest.replace('</manifest>', `    <uses-permission android:name="${name}" />\n</manifest>`);
    }
}
writeFileSync(manifestPath, manifest);
