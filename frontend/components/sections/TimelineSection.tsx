import { Timeline } from "@/components/client";

export default function TimelineSection() {
  return (
    <Timeline
      title="From one short message to a working prototype."
      label="From message to prototype in six weeks"
      weekLabel="Week"
      steps={[
        {
          week: 0,
          name: "Message",
          title: "Tell us what you need.",
          line: "One short message is enough to start.",
        },
        {
          week: 1,
          name: "Structure",
          title: "Make it tangible.",
          line: "An answer you can see. A direction you can test.",
        },
        {
          week: 3,
          name: "Design",
          title: "Design.",
          line: "Every detail earns its place.",
        },
        {
          week: 6,
          name: "Prototype",
          title: "Live prototype.",
          line: "Your intelligence. In your hands.",
        },
      ]}
      visuals={{
        message: {
          to: "To",
          recipient: "Bonanza Studios team",
          prompt:
            "Hi Bonanza team, we have five years of revenue sitting in spreadsheets. Could you help us see what it’s really telling us?",
          file: "revenue-2017-2021.xlsx",
        },
        sent: { title: "Message sent" },
        shipped: { title: "Sprint shipped.", href: "/service/design-retainer" },
        app: {
          url: "revenue.yourcompany.app",
          name: "Revenue",
          nav: ["Overview", "Markets", "Products", "Reports"],
          title: "Revenue, understood.",
          filter: "FY 2021 · All markets",
        },
        cards: {
          revenue: {
            label: "Revenue",
            value: "€10.4M",
            change: "23.8%",
            comparison: "vs. 2020",
          },
          growth: {
            label: "Monthly growth",
            start: "Jan",
            end: "Dec 2021",
            months: [
              "Jan",
              "Feb",
              "Mar",
              "Apr",
              "May",
              "Jun",
              "Jul",
              "Aug",
              "Sep",
              "Oct",
              "Nov",
              "Dec",
            ],
            values: [
              "€0.64M",
              "€0.68M",
              "€0.72M",
              "€0.70M",
              "€0.78M",
              "€0.82M",
              "€0.85M",
              "€0.88M",
              "€0.94M",
              "€1.02M",
              "€1.12M",
              "€1.25M",
            ],
          },
          markets: {
            label: "Markets",
            rows: [
              { name: "EU", share: 52, value: "52%" },
              { name: "US", share: 31, value: "31%" },
              { name: "APAC", share: 17, value: "17%" },
            ],
          },
          mix: {
            label: "Revenue mix",
            share: 62,
            value: "62%",
            name: "Recurring",
            detail: "Subscriptions",
          },
          finding: {
            label: "The finding",
            before: "Q4 drove",
            highlight: "32.6%",
            after: "of the year.",
            note: "Your strongest quarter.",
          },
          sources: {
            label: "Sources",
            rows: [
              { name: "Monthly records", value: "12" },
              { name: "Markets", value: "3" },
              { name: "Reconciled", value: "100%" },
            ],
          },
        },
      }}
    />
  );
}
