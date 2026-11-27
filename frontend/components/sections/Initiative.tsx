import { Counters } from "@/components/client";

export default function Initiative() {
  return (
    <section className="section">
      <div className="container">
        <div className="row-layout mb-64 absj9q_root text-align-center align-items-center mx-auto">
          <h2 className="absj9q_title">
            Your next big initiative{" "}
            <span className="text-color-secondary display-block">
              doesn’t need another planning phase.
            </span>
          </h2>
        </div>
        <Counters
          labels={{
            plan: "Days in another planning phase",
            live: "Days to a live product",
          }}
          days={{ plan: 548, live: 90 }}
        />
      </div>
    </section>
  );
}
