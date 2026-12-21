const { withAndroidManifest } = require('@expo/config-plugins');

/**
 * expo-image-picker의 `microphonePermission: false`는 iOS 마이크 문구만 빼려는 설정인데,
 * Android에서는 RECORD_AUDIO를 매니페스트에서 제거(tools:node="remove")해 버린다.
 * 음성 질문·AI 통화에 마이크가 필요하므로, 다른 플러그인이 다 끝난 뒤에 제거 표시를 지우고 권한을 되살린다.
 */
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
