"use client";
import type { ReactNode } from "react";

/**
 * Page opening, split like the landing's sections: the heading (white line, grey line), one
 * sentence and the page's main action on the left; the instrument (LED readouts, key facts) on
 * the right.
 */
export function Hero(props: { title: ReactNode; sub?: ReactNode; lede?: ReactNode; actions?: ReactNode; side?: ReactNode; children?: ReactNode }) {
  return (
    <header className={`hero ${props.side ? "split" : ""}`}>
      <div className="hero-main">
        <h1>
          {props.title}
          {props.sub && (
            <>
              {" "}
              <span className="text-color-secondary display-block">{props.sub}</span>
            </>
          )}
        </h1>
        {props.lede && <p className="lede">{props.lede}</p>}
        {props.actions && <div className="hero-actions">{props.actions}</div>}
        {props.children}
      </div>
      {props.side && <div className="hero-side">{props.side}</div>}
    </header>
  );
}

/**
 * A numbered chapter: the number, heading and one explanatory sentence sit in a sticky rail on the
 * left; the content runs on the right. On narrow screens the rail stacks on top.
 */
export function Chapter(props: { n: number; title: ReactNode; intro?: ReactNode; rail?: ReactNode; children: ReactNode; id?: string; tone?: "warn" | "bad" }) {
  return (
    <section className="chapter" id={props.id} data-tone={props.tone}>
      <div className="chapter-rail">
        <div className="rail-inner">
          <span className="chapter-n">{String(props.n).padStart(2, "0")}</span>
          <h2>{props.title}</h2>
          {props.intro && <p className="chapter-intro">{props.intro}</p>}
          {props.rail}
        </div>
      </div>
      <div className="chapter-body">{props.children}</div>
    </section>
  );
}

/**
 * A process laid out along a hairline with one lit LED per step, like the landing's timeline.
 * `at` lights the steps up to and including that index (all when undefined).
 */
export function Sequence(props: { steps: { name: string; title: ReactNode; line: ReactNode }[]; at?: number }) {
  return (
    <ol className="sequence" style={{ ["--n" as string]: props.steps.length }}>
      {props.steps.map((s, i) => (
        <li key={s.name} data-lit={props.at === undefined || i <= props.at || undefined} data-current={props.at === i || undefined}>
          <span className="seq-name">
            <i aria-hidden />
            {String(i + 1).padStart(2, "0")} · {s.name}
          </span>
          <h3>{s.title}</h3>
          <p>{s.line}</p>
        </li>
      ))}
    </ol>
  );
}

/** Label/value pairs as one line of facts separated by hairlines (a spec strip). */
export function Facts(props: { items: [ReactNode, ReactNode][] }) {
  return (
    <dl className="facts">
      {props.items.map(([k, v], i) => (
        <div key={i}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
