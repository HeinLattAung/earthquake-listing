const { existsSync } = require("node:fs");
const { resolve } = require("node:path");
const { withAppBuildGradle } = require("expo/config-plugins");

const FOLDER = resolve(__dirname, "../signing");

function change(gradle, from, to) {
  if (!gradle.includes(from)) throw new Error(`The build file of Android has changed. Not found: ${from}`);
  return gradle.replace(from, to);
}

/** Signs the release with our own key. Otherwise Expo takes a key that everybody has. */
module.exports = (config) =>
  existsSync(`${FOLDER}/release.keystore`)
    ? withAppBuildGradle(config, (build) => {
        const withKey = change(
          build.modResults.contents,
          "    signingConfigs {\n",
          `    signingConfigs {
        release {
            def ours = new Properties()
            file('${FOLDER}/release.properties').withInputStream { ours.load(it) }
            storeFile file('${FOLDER}/release.keystore')
            storePassword ours.password
            keyAlias 'release'
            keyPassword ours.password
        }
`,
        );
        build.modResults.contents = change(
          withKey,
          "// see https://reactnative.dev/docs/signed-apk-android.\n            signingConfig signingConfigs.debug",
          "// see https://reactnative.dev/docs/signed-apk-android.\n            signingConfig signingConfigs.release",
        );
        return build;
      })
    : config;
