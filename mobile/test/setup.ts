import "../src/setup.ts";

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

/** The files of the phone, without a phone. */
jest.mock("expo-file-system", () => {
  const files = new Map<string, string>();
  class File {
    uri: string;
    constructor(...parts: string[]) {
      this.uri = parts.join("/");
    }
    get exists() {
      return files.has(this.uri);
    }
    modificationTime = Date.now();
    text = async () => files.get(this.uri)!;
    write = async (text: string) => void files.set(this.uri, text);
  }
  return { File, Paths: { document: "files" }, files };
});
