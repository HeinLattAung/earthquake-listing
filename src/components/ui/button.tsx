"use client";

import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { LoaderCircle } from "lucide-react";
import type { ComponentProps } from "react";
import { buttonStyle } from "./button-style.ts";

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonStyle> & {
    /** The action is running. The label and the width stay the same. */
    isWaiting?: boolean;
    /** Like `disabled`, but it keeps the keyboard focus. For a button that can end its own use. */
    isOff?: boolean;
  };

export function Button({
  className,
  kind,
  isWaiting = false,
  isOff = false,
  onClick,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type="button"
      className={cn(buttonStyle({ kind }), isWaiting && "cursor-progress", className)}
      // Not `disabled`: that would drop the keyboard focus in the middle of an action.
      aria-disabled={isWaiting || isOff || undefined}
      data-off={isOff || undefined}
      aria-busy={isWaiting || undefined}
      onClick={isWaiting || isOff ? (event) => event.preventDefault() : onClick}
      {...props}
    >
      {isWaiting && (
        <LoaderCircle
          aria-hidden
          className={cn("absolute size-3.5 animate-spin", kind === "text" ? "-right-5" : "left-1.5")}
        />
      )}
      {children}
    </button>
  );
}
