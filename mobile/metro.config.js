const { getDefaultConfig } = require("expo/metro-config");
const path = require("node:path");

const config = getDefaultConfig(__dirname);
// The website's calculations, words and data are used as they are.
config.watchFolders = [path.resolve(__dirname, "../src")];
// They have no packages of their own, and must not use those of the website.
config.resolver.nodeModulesPaths = [path.resolve(__dirname, "node_modules")];

module.exports = config;
