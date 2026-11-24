/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({
  type: 'widget',
  name: 'QuestLogWidget',
  displayName: 'QuestLog',
  deploymentTarget: '17.0', // interactive widgets (AppIntent buttons)
  colors: {
    $accent: '#FF9F43',
    $widgetBackground: '#0B0B14',
  },
  entitlements: {
    'com.apple.security.application-groups': config.ios.entitlements['com.apple.security.application-groups'],
  },
});
