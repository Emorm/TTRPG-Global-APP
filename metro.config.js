// Learn more https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Web: expo-sqlite runs as WebAssembly and needs SharedArrayBuffer, which browsers only allow
// on cross-origin isolated pages (the two headers below; the hosting config sets the same ones).
// require-corp, not credentialless: Safari (iPhone) only knows require-corp, and the app loads nothing cross-origin.
config.resolver.assetExts.push('wasm');
config.server.enhanceMiddleware = (middleware) => {
  return (req, res, next) => {
    res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    middleware(req, res, next);
  };
};

module.exports = config;
