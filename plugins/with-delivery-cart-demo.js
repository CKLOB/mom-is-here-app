const { withSettingsGradle } = require('@expo/config-plugins');

const ANCHOR = 'expoAutolinking.useExpoModules()';
const LINE = 'expoAutolinking.searchPaths = ["../native-demo"]';

module.exports = function withDeliveryCartDemo(config) {
  return withSettingsGradle(config, (c) => {
    const src = c.modResults.contents;
    if (src.includes(LINE)) return c;
    if (!src.includes(ANCHOR)) {
      throw new Error(`[with-delivery-cart-demo] settings.gradle에서 ${ANCHOR}를 찾지 못했어요.`);
    }
    c.modResults.contents = src.replace(ANCHOR, `${LINE}\n${ANCHOR}`);
    return c;
  });
};
