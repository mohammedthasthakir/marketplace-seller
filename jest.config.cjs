module.exports = {
  preset: "jest-expo",
  moduleNameMapper: { "^@/(.*)$": "<rootDir>/src/adapters/local/legacy/$1" },
  setupFilesAfterEnv: ["<rootDir>/src/test/setup.js"],
  testPathIgnorePatterns: ["/node_modules/", "/dist/"],
  transformIgnorePatterns: ["node_modules/(?!(?:(?:jest-)?react-native|@react-native|expo(?:nent)?|@expo(?:nent)?|@react-navigation|react-navigation|@unimodules|unimodules|sentry-expo|react-native-svg))"],
};
