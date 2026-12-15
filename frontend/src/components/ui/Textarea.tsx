import { useId, type TextareaHTMLAttributes } from "react";
import { cn } from "./cn";

type Props = TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string };

export function Textarea({ label, id, className, ...props }: Props) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  return (
    <div className="space-y-1.5">
      <label htmlFor={fieldId} className="block text-sm font-semibold text-ink">
        {label}
      </label>
      <textarea
        id={fieldId}
        className={cn(
          "w-full resize-y rounded-xl border border-line bg-bg2 px-3.5 py-2.5 text-[15px] text-ink outline-none focus:border-pri focus:ring-2 focus:ring-pri/25",
          className,
        )}
        {...props}
      />
    </div>
  );
}
