"use client";
import { useState, type ReactNode } from "react";
import { short } from "@/lib/format";

export function Panel(props: { title?: ReactNode; aside?: ReactNode; className?: string; children: ReactNode; id?: string }) {
  return (
    <section className={`panel ${props.className ?? ""}`} id={props.id}>
      {(props.title || props.aside) && (
        <div className="panel-head">
          {typeof props.title === "string" ? <h3>{props.title}</h3> : props.title}
          {props.aside}
        </div>
      )}
      {props.children}
    </section>
  );
}

export function Stat(props: { label: string; value: ReactNode; sub?: ReactNode; mono?: boolean }) {
  return (
    <div className="stat">
      <span className="label">{props.label}</span>
      <span className={`value ${props.mono ? "mono" : ""}`}>{props.value}</span>
      {props.sub !== undefined && <span className="sub">{props.sub}</span>}
    </div>
  );
}

export type Tone = "ok" | "info" | "warn" | "bad" | "signal" | "muted";
export function Badge(props: { tone?: Tone; plain?: boolean; children: ReactNode; title?: string }) {
  const tone = props.tone && props.tone !== "muted" ? props.tone : "";
  return (
    <span className={`badge ${tone} ${props.plain ? "plain" : ""}`} title={props.title}>
      {props.children}
    </span>
  );
}

export function Hash(props: { value: string; href?: string; head?: number; tail?: number; full?: boolean }) {
  const [copied, setCopied] = useState(false);
  const text = props.full ? props.value : short(props.value, props.head ?? 6, props.tail ?? 4);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(props.value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  };
  return (
    <span className="hash" title={props.value}>
      {props.href ? (
        <a href={props.href} target="_blank" rel="noreferrer">
          {text}
        </a>
      ) : (
        <span>{text}</span>
      )}
      <button type="button" onClick={copy} aria-label="Copy">
        {copied ? "copied" : "copy"}
      </button>
    </span>
  );
}

export function Btn(
  props: React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: "primary" | "signal" | "danger" | "ghost";
    size?: "sm" | "big";
    busy?: boolean;
    ref?: React.Ref<HTMLButtonElement>; // React 19: ref is a plain prop
  },
) {
  const { variant, size, busy, className, children, disabled, ...rest } = props;
  return (
    <button {...rest} disabled={disabled || busy} className={`btn ${variant ?? ""} ${size ?? ""} ${className ?? ""}`}>
      {busy && <span className="spin" aria-hidden />}
      {children}
    </button>
  );
}

export function Field(props: { label: string; hint?: ReactNode; error?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="field">
      <label htmlFor={props.htmlFor}>{props.label}</label>
      {props.children}
      {props.error ? <span className="err">{props.error}</span> : props.hint ? <span className="hint">{props.hint}</span> : null}
    </div>
  );
}

export function Skeleton(props: { h?: number; w?: string | number }) {
  return <div className="skeleton" style={{ height: props.h ?? 20, width: props.w ?? "100%" }} aria-hidden />;
}

export function Empty(props: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <h3>{props.title}</h3>
      {props.children && <p className="small">{props.children}</p>}
      {props.action}
    </div>
  );
}

export function Note(props: { tone?: "ok" | "warn" | "bad"; children: ReactNode }) {
  return (
    <div className={`note ${props.tone ?? ""}`} role={props.tone === "bad" ? "alert" : undefined}>
      {props.children}
    </div>
  );
}

/** Error from a failed fetch, with a retry button. */
export function LoadError(props: { error: Error; retry?: () => void }) {
  return (
    <Note tone="bad">
      <div className="row-between">
        <span>{props.error.message}</span>
        {props.retry && (
          <Btn size="sm" variant="ghost" onClick={props.retry}>
            Retry
          </Btn>
        )}
      </div>
    </Note>
  );
}
