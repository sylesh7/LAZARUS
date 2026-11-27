import { Button, CtaBanner, LucideIcon } from "@/components/client";

export default function NotFound() {
  return (
    <main>
      <section className="section y-align-center min-height-screen">
        <div className="container">
          <div className="row-layout y-align-center gap-40 p-64 bg-dark radius-l text-align-center max-width-narrow mx-auto">
            <span
              className="icon-xl icon-wrap text-color-accent"
              aria-hidden="true"
            >
              <span className="icon-glow" />
              <LucideIcon
                icon={{
                  name: "search-x",
                  size: 24,
                  node: [
                    ["path", { d: "m13.5 8.5-5 5", key: "1cs55j" }],
                    ["path", { d: "m8.5 8.5 5 5", key: "a8mexj" }],
                    ["circle", { cx: "11", cy: "11", r: "8", key: "4ej97u" }],
                    ["path", { d: "m21 21-4.3-4.3", key: "1qie3q" }],
                  ],
                }}
              />
            </span>
            <div className="row-layout gap-16">
              <h1 className="text-h3 m-0">
                {"Sorry, we couldn't find what you're looking for"}
              </h1>
              <p>
                {"It looks like the page you're trying to load doesn't exist."}
              </p>
            </div>
            <Button href="/">Homepage</Button>
          </div>
        </div>
      </section>
      <CtaBanner
        title="Looking for something specific?"
        description="Book a short call and tell us what you're working on. We'll point you in the right direction."
        ctaLabel="Book a Call"
      />
    </main>
  );
}
