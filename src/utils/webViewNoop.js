// Silent no-op shim — react-native-webview is not supported on web.
// metro.config.js redirects the module here so no error is logged.
import React from 'react';
import { View } from 'react-native';

export default function WebView() { return React.createElement(View, null); }
export { WebView };
