const { withAndroidManifest } = require('@expo/config-plugins');

module.exports = function withKeepRecordAudio(config) {
  return withAndroidManifest(config, (c) => {
    const manifest = c.modResults.manifest;
    const perms = (manifest['uses-permission'] ??= []);
    const name = 'android.permission.RECORD_AUDIO';
    const found = perms.filter((p) => p.$['android:name'] === name);
    for (const p of found) delete p.$['tools:node'];
    if (found.length === 0) perms.push({ $: { 'android:name': name } });
    return c;
  });
};
