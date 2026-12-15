module.exports = ({ config }) => ({
  ...config,
  ...(process.env.PARTLANE_ANDROID_PACKAGE
    ? { android: { ...config.android, package: process.env.PARTLANE_ANDROID_PACKAGE } }
    : {}),
  ...(process.env.PARTLANE_IOS_BUNDLE_IDENTIFIER
    ? { ios: { ...config.ios, bundleIdentifier: process.env.PARTLANE_IOS_BUNDLE_IDENTIFIER } }
    : {}),
});
