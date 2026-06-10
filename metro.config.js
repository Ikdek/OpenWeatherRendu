// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// On web, react-native-webview logs "does not support this platform" even when
// not used. Redirect it to a silent no-op — MapScreen.web.js uses <iframe> instead.
const _resolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === 'web' && moduleName === 'react-native-webview') {
    return {
      type: 'sourceFile',
      filePath: path.resolve(__dirname, 'src/utils/webViewNoop.js'),
    };
  }
  if (_resolve) return _resolve(context, moduleName, platform);
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
