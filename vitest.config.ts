import { defineConfig } from "vitest/config";

/** The tests check Thai too, although it is not on the site yet. */
export default defineConfig({ test: { env: { NEXT_PUBLIC_THAI: "on" } } });
