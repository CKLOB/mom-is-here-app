const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// inlineRem 16: Tailwind 간격(p-4 = 1rem)을 16px로. 기본값 14면 4pt 그리드가 어긋난다
module.exports = withNativeWind(config, {
  input: './global.css',
  configPath: './tailwind.config.ts',
  inlineRem: 16,
});
