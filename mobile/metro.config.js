// The calculator logic lives in ../packages/subnet-core, shared with the
// desktop app and linked here as a file: dependency (a symlink). Metro only
// sees files under its watch folders, so add that package explicitly.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const sharedCore = path.resolve(__dirname, '../packages/subnet-core');

config.watchFolders = [...(config.watchFolders || []), sharedCore];
// The package has no node_modules of its own; resolve everything from here.
config.resolver.nodeModulesPaths = [path.resolve(__dirname, 'node_modules')];

module.exports = config;
