import next from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

const config = [
  ...next,
  ...typescript,
  {
    // The core is plain TypeScript. It must not know about React, Next.js or where data comes from.
    files: ["src/core/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            "react*",
            "next*",
            "node:*",
            "**/data/*",
            "**/words/*",
            "**/app/*",
            "**/features/*",
            "**/components/*",
          ],
        },
      ],
    },
  },
];

export default config;
