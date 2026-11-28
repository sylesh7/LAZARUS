import { Counters } from "@/components/client";

export default function Initiative() {
  return (
    <section className="section">
      <div className="container">
        <div className="row-layout mb-64 absj9q_root text-align-center align-items-center mx-auto">
          <h2 className="absj9q_title">
            A dead host is noticed{" "}
            <span className="text-color-secondary display-block">
              within one lease.
            </span>
          </h2>
        </div>
        <Counters
          labels={{
            plan: "Blocks in a steady lease (about 60 s)",
            live: "Blocks in a demo lease (about 20 s)",
          }}
          days={{ plan: 45, live: 15 }}
        />
      </div>
    </section>
  );
}
