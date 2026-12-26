import { cn } from "cn";
import { ChevronDown, TriangleAlert } from "lucide-react";
import { type ComponentProps, type ReactNode, useId } from "react";

export const controlStyle =
  "min-h-11 w-full rounded-control border border-control bg-page text-ink transition-colors hover:bg-hover " +
  "disabled:cursor-not-allowed disabled:border-line disabled:bg-transparent disabled:text-soft aria-invalid:border-ink";

export type FieldProps = {
  label: ReactNode;
  hint?: ReactNode;
  /** What is wrong and how to fix it. */
  error?: ReactNode;
  /** Puts the label beside the control. */
  isInline?: boolean;
  className?: string;
};

export function TextField({
  label,
  hint,
  error,
  isInline,
  className,
  ...props
}: FieldProps & Omit<ComponentProps<"input">, "className">) {
  const field = useField(hint, error);
  return (
    <Field {...{ label, hint, error, isInline, className, field }}>
      <input
        type="text"
        autoComplete="off"
        {...props}
        {...field.control}
        className={cn(controlStyle, "px-3 placeholder:text-soft")}
      />
    </Field>
  );
}

/** The phone's own picker is easier to use than one we could draw. */
export function SelectField({
  label,
  hint,
  error,
  isInline,
  className,
  children,
  ...props
}: FieldProps & Omit<ComponentProps<"select">, "className">) {
  const field = useField(hint, error);
  return (
    <Field {...{ label, hint, error, isInline, className, field }}>
      <span className="relative block">
        <select {...props} {...field.control} className={cn(controlStyle, "peer appearance-none pr-10 pl-3")}>
          {children}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 peer-disabled:text-soft"
        />
      </span>
    </Field>
  );
}

export function useField(hint: ReactNode, error: ReactNode) {
  const id = useId();
  const note = error || hint ? `${id}-note` : undefined;
  return { note, control: { id, "aria-describedby": note, "aria-invalid": error ? true : undefined } };
}

export function Field({
  label,
  hint,
  error,
  isInline,
  className,
  field,
  children,
}: FieldProps & { field: ReturnType<typeof useField>; children: ReactNode }) {
  return (
    <div
      className={cn("grid content-start gap-x-3 gap-y-1", isInline && "grid-cols-[auto_1fr] items-center", className)}
    >
      <label htmlFor={field.control.id} className="font-strong">
        {label}
      </label>
      {children}
      {field.note && (
        <p id={field.note} className={cn("type-small", error ? "flex gap-2" : "text-soft", isInline && "col-start-2")}>
          {error && <TriangleAlert aria-hidden className="mt-1 size-4 shrink-0" />}
          {error ?? hint}
        </p>
      )}
    </div>
  );
}
