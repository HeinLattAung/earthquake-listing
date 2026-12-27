const { existsSync } = require("node:fs");

const FIREBASE = "./google-services.json";

/** Adds the Firebase file to app.json. It is not in the repository. Without it the app works, but gets no messages. */
module.exports = ({ config }) =>
  existsSync(`${__dirname}/${FIREBASE}`)
    ? { ...config, android: { ...config.android, googleServicesFile: FIREBASE } }
    : config;
