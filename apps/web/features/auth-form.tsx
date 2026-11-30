"use client";
import { useState } from "react";
import { useForm, type FieldValues, type Path } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { ZodType } from "zod";
import { Button } from "@/components/ui/button";

export type Field<T> = { name: Path<T>; label: string; type?: string; autoComplete?: string };
const input = "mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm";

// Generic form: validates with the shared Zod schema, shows server errors, announces status for screen readers.
export function AuthForm<T extends FieldValues>({ schema, fields, submitLabel, defaults, onSubmit, successMessage }: {
  schema: ZodType<T, any, any>; fields: Field<T>[]; submitLabel: string; defaults?: Partial<T>;
  onSubmit: (v: T) => Promise<string | void>; successMessage?: string;
}) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<T>({ resolver: zodResolver(schema), defaultValues: defaults as never });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <form noValidate className="space-y-4" onSubmit={handleSubmit(async (v) => {
      setMsg(null);
      try { const t = await onSubmit(v); if (t || successMessage) setMsg({ ok: true, text: (t as string) || successMessage! }); }
      catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : "Something went wrong" }); }
    })}>
      {fields.map((f) => {
        const err = errors[f.name]?.message as string | undefined; const eid = `${f.name}-error`;
        return (
          <div key={f.name}>
            <label htmlFor={`f-${f.name}`} className="block text-sm font-medium">{f.label}</label>
            <input id={`f-${f.name}`} type={f.type ?? "text"} autoComplete={f.autoComplete} aria-invalid={!!err} aria-describedby={err ? eid : undefined} className={input} {...register(f.name)} />
            {err && <span id={eid} role="alert" className="mt-1 block text-sm text-destructive">{err}</span>}
          </div>
        );
      })}
      <div aria-live="polite">{msg && <p role={msg.ok ? "status" : "alert"} className={`text-sm ${msg.ok ? "text-success" : "text-destructive"}`}>{msg.text}</p>}</div>
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>{isSubmitting ? "Please wait…" : submitLabel}</Button>
    </form>
  );
}
