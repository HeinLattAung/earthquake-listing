import { cva } from "class-variance-authority";

/** Also for links that should look like a button. */
export const buttonStyle = cva(
  "relative inline-flex min-h-11 items-center justify-center gap-2 transition-colors disabled:cursor-not-allowed data-off:cursor-not-allowed",
  {
    variants: {
      kind: {
        main: "rounded-control bg-ink px-6 text-page hover:bg-ink/90 active:bg-ink/82 disabled:bg-line disabled:text-selected-soft",
        outline:
          "rounded-control border border-control px-6 hover:bg-hover active:bg-press disabled:border-dashed disabled:bg-transparent disabled:text-soft",
        text: "underline underline-offset-4 hover:decoration-2 active:text-soft disabled:text-soft disabled:no-underline data-off:text-soft data-off:no-underline",
      },
    },
    defaultVariants: { kind: "main" },
  },
);
