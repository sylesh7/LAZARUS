import Image from "next/image";
import { MediaCard } from "@/components/client";

export default function CaseStudies() {
  return (
    <section id="case-studies" className="section">
      <div className="container">
        <div className="pb-128">
          <div className="row-layout mb-64 absj9q_root ">
            <h2 className="absj9q_title">
              The difference between 90 days and 18 months?{" "}
              <span className="text-color-secondary display-block">
                The partner.
              </span>
            </h2>
            <p className="text-body-l">
              {
                "Here's what happens when you stop gathering requirements and start shipping outcomes."
              }
            </p>
          </div>
        </div>
        <div className="row-layout gap-200">
          <div key="0" className="parallax-trigger display-grid _2oOw3W_root">
            <div
              key="0"
              className="parallax parallax-l _2oOw3W_start "
              style={{ "--span": 5 }}
            >
              <MediaCard
                title="Complex multi-stakeholder project. Core concept validated in two weeks with officers and decision-makers in the room."
                href="/case-study/pima"
                thumb={{
                  data: {
                    brand: {
                      accent: "#2f7fd6",
                      ink: "#10294d",
                      soft: "#d6e6f8",
                      surface: "#f2f7fc",
                    },
                    headline: {
                      value: "2",
                      label: "weeks",
                      context: "to a validated concept",
                    },
                    stats: [
                      { value: "4", label: "iterations" },
                      { value: "1", label: "process for every inspector" },
                    ],
                    highlights: ["Checklist", "Photos", "Report"],
                    trend: { direction: "up", from: "Day 1", to: "Week 2" },
                    product: {
                      name: "PIMA",
                      icon: "check",
                      screen: "Inspection",
                    },
                  },
                  type: "bento",
                }}
                logo={{
                  src: {
                    src: "/images/clients/pima.webp",
                    width: 400,
                    height: 160,
                  },
                  alt: "PIMA logo",
                }}
                aspectRatio="3 / 4"
              />
            </div>
            <div
              key="1"
              className="parallax parallax-s _2oOw3W_end "
              style={{ "--span": 6 }}
            >
              <MediaCard
                title="From UK brand to German market. 3 products live in 12 months"
                href="/case-study/homeserve"
                thumb={{
                  data: {
                    brand: {
                      accent: "#e2231a",
                      ink: "#1f1d1c",
                      soft: "#f9e1df",
                      surface: "#fbf8f6",
                    },
                    headline: {
                      value: "3",
                      label: "products live",
                      context: "in 12 months",
                    },
                    stats: [
                      { value: "30+", label: "propositions tested" },
                      { value: "4", label: "testing cycles" },
                    ],
                    highlights: [
                      "Checkout rebuilt",
                      "Compliance passed",
                      "German users",
                    ],
                    trend: {
                      direction: "up",
                      from: "UK brand",
                      to: "German market",
                    },
                    product: {
                      name: "HomeServe",
                      icon: "cart",
                      screen: "Checkout",
                    },
                  },
                  type: "graph",
                }}
                logo={{
                  src: {
                    src: "/images/clients/homeserve.webp",
                    width: 400,
                    height: 160,
                  },
                  alt: "HomeServe logo",
                }}
                aspectRatio="4 / 3"
              />
            </div>
          </div>
          <div key="1" className="parallax-trigger display-grid _2oOw3W_root">
            <div
              key="0"
              className="parallax parallax-s _2oOw3W_start "
              style={{ "--span": 8 }}
            >
              <MediaCard
                title="They were about to build a self-service app. Our workshops showed them they needed something completely different."
                href="/case-study/antragplus"
                thumb={{
                  data: {
                    brand: {
                      accent: "#1f4fd8",
                      ink: "#0f1d44",
                      soft: "#dce4fa",
                      surface: "#f5f7fe",
                    },
                    headline: {
                      value: "5 → 1",
                      label: "tools",
                      context: "one replaces five",
                    },
                    stats: [
                      { value: "1", label: "day to first use" },
                      { value: "4", label: "weeks of discovery and UX" },
                    ],
                    highlights: ["Research", "Drafting", "Templates"],
                    trend: { direction: "down", from: "5 tools", to: "1 tool" },
                    product: {
                      name: "AntragPlus",
                      icon: "check",
                      screen: "Grant writing",
                    },
                  },
                  type: "ui",
                }}
                logo={{
                  src: {
                    src: "/images/clients/antragplus.webp",
                    width: 400,
                    height: 160,
                  },
                  alt: "Antragplus logo",
                }}
                aspectRatio="16 / 9"
              />
            </div>
            <div
              key="1"
              className="parallax parallax-l _2oOw3W_end _2oOw3W_centered"
              style={{ "--span": 3 }}
            >
              <figure className="row-layout m-0 gap-24 pl-24 line-left">
                <blockquote className="text-body text-color-heading m-0 B-45UG_ruleQuote">
                  They came in wanting to build a self-service portal. Two
                  workshops later, the entire product direction changed. That
                  pivot saved them months of building the wrong thing.
                </blockquote>
                <figcaption className="y-align-center text-align-left gap-12 text-body-s">
                  <span className="radius-pill flex-none overflow-hidden border-default B-45UG_avatar ">
                    <Image
                      src={{
                        src: "/images/team/behrad-mirafshar.webp",
                        width: 1500,
                        height: 1188,
                      }}
                      alt="Portrait of Behrad Mirafshar"
                      sizes="32px"
                      className="display-block width-100 height-auto aspect-ratio-square object-fit-cover B-45UG_photo"
                    />
                  </span>
                  <div>
                    <div className="text-color-heading font-weight-heading">
                      Behrad Mirafshar
                    </div>
                    <div className="text-color-secondary">
                      {"Founder & CEO"}
                    </div>
                  </div>
                </figcaption>
              </figure>
            </div>
          </div>
          <div key="2" className="parallax-trigger display-grid _2oOw3W_root">
            <div
              key="0"
              className="parallax parallax-l _2oOw3W_start "
              style={{ "--span": 5 }}
            >
              <MediaCard
                title="Acquired app. Months of limbo. Live on iOS and Android in 3 months."
                href="/case-study/dearest"
                thumb={{
                  data: {
                    brand: {
                      accent: "#e8b130",
                      ink: "#2c433c",
                      soft: "#dbe6e1",
                      surface: "#f2f5f3",
                      onAccent: "#1f2f2a",
                    },
                    headline: {
                      value: "3",
                      label: "months",
                      context: "to iOS and Android",
                    },
                    stats: [
                      { value: "2", label: "platforms live" },
                      { value: "1", label: "pivot from B2C to B2B" },
                    ],
                    highlights: [
                      "Coach bookings",
                      "Core flows",
                      "iOS and Android",
                    ],
                    trend: { direction: "up", from: "Limbo", to: "Live" },
                    product: {
                      name: "Dearest",
                      icon: "calendar",
                      screen: "Coach session",
                    },
                  },
                  type: "bento",
                }}
                logo={{
                  src: {
                    src: "/images/clients/dearest.webp",
                    width: 400,
                    height: 160,
                  },
                  alt: "Dearest logo",
                }}
                aspectRatio="3 / 4"
              />
            </div>
            <div
              key="1"
              className="parallax parallax-s _2oOw3W_end "
              style={{ "--span": 6 }}
            >
              <MediaCard
                title="100k+ downloads. €20M raised. Two years embedded. They just extended for another six months."
                href="/case-study/ostrom"
                thumb={{
                  data: {
                    brand: {
                      accent: "#1ccbb0",
                      ink: "#13235b",
                      soft: "#c6ebe3",
                      surface: "#f1f8f6",
                    },
                    headline: {
                      value: "100k+",
                      label: "downloads",
                      context: "€20M raised",
                    },
                    stats: [
                      { value: "2+", label: "years embedded" },
                      { value: "−50%", label: "charging costs" },
                    ],
                    highlights: [
                      "VPP feature",
                      "Landing pages",
                      "User testing",
                    ],
                    trend: {
                      direction: "up",
                      from: "Trial month",
                      to: "6-month extension",
                    },
                    product: {
                      name: "Ostrom",
                      icon: "bolt",
                      screen: "Optimized VPP charge",
                    },
                  },
                  type: "graph",
                }}
                logo={{
                  src: {
                    src: "/images/clients/ostrom.webp",
                    width: 400,
                    height: 160,
                  },
                  alt: "Ostrom logo",
                }}
                aspectRatio="4 / 3"
              />
            </div>
          </div>
          <div key="3" className="parallax-trigger display-grid _2oOw3W_root">
            <div
              key="0"
              className="parallax parallax-s _2oOw3W_start "
              style={{ "--span": 8 }}
            >
              <MediaCard
                title="No direction. No launches. 4 weeks later: 150 leads and a pivot that landed enterprise contracts"
                href="/case-study/smartlegal"
                thumb={{
                  data: {
                    brand: {
                      accent: "#1f40e0",
                      ink: "#141b3f",
                      soft: "#dfe3fb",
                      surface: "#f5f6fe",
                    },
                    headline: {
                      value: "150",
                      label: "leads",
                      context: "in 4 weeks",
                    },
                    stats: [
                      { value: "24", label: "qualified" },
                      { value: "$38K", label: "pipeline" },
                    ],
                    highlights: ["Business", "Estate", "Accidents"],
                    trend: { direction: "up", from: "Week 1", to: "Week 4" },
                    product: {
                      name: "Allie",
                      icon: "chat",
                      screen: "Your legal assistant",
                    },
                  },
                  type: "ui",
                }}
                logo={{
                  src: {
                    src: "/images/clients/smartlegal.webp",
                    width: 364,
                    height: 160,
                  },
                  alt: "SmartLegal logo",
                }}
                aspectRatio="16 / 9"
              />
            </div>
            <div
              key="1"
              className="parallax parallax-l _2oOw3W_end _2oOw3W_centered"
              style={{ "--span": 3 }}
            >
              <figure className="row-layout m-0 gap-24 pl-24 line-left">
                <blockquote className="text-body text-color-heading m-0 B-45UG_ruleQuote">
                  {
                    "Bonanza has surpassed all our expectations. We regard them as our Chief Growth & Product Officer"
                  }
                </blockquote>
                <figcaption className="y-align-center text-align-left gap-12 text-body-s">
                  <span className="radius-pill flex-none overflow-hidden border-default B-45UG_avatar ">
                    <Image
                      src={{
                        src: "/images/people/ahswant-akula.webp",
                        width: 512,
                        height: 512,
                      }}
                      alt="Ahswant Akula, CEO at Smart Legal"
                      sizes="32px"
                      className="display-block width-100 height-auto aspect-ratio-square object-fit-cover B-45UG_photo"
                    />
                  </span>
                  <div>
                    <div className="text-color-heading font-weight-heading">
                      Ahswant Akula
                    </div>
                    <div className="text-color-secondary">
                      {"CEO & Co-founder"}
                    </div>
                  </div>
                </figcaption>
              </figure>
            </div>
          </div>
          <div key="4" className="parallax-trigger display-grid _2oOw3W_root">
            <div
              key="0"
              className="parallax parallax-s _2oOw3W_start "
              style={{ "--span": 6 }}
            >
              <MediaCard
                title="Examining the design of choice screens in the context of the Digital Markets Act"
                href="/case-study/beuc"
                thumb={{
                  data: {
                    brand: {
                      accent: "#0a78f0",
                      ink: "#0d1b33",
                      soft: "#d8e9fd",
                      surface: "#f4f8fe",
                    },
                    headline: {
                      value: "7",
                      label: "designs tested",
                      context: "for EU choice screens",
                    },
                    stats: [
                      { value: "6", label: "months of study" },
                      { value: "2", label: "research methods" },
                    ],
                    highlights: ["Workshops", "Prototypes", "Interviews"],
                    trend: {
                      direction: "up",
                      from: "Gatekeeper first",
                      to: "Fair choice",
                    },
                    product: {
                      name: "Choice screen",
                      icon: "check",
                      screen: "Choose your browser",
                    },
                  },
                  type: "bento",
                }}
                logo={{
                  src: {
                    src: "/images/clients/beuc.webp",
                    width: 400,
                    height: 160,
                  },
                  alt: "BEUC logo",
                }}
                aspectRatio="4 / 3"
              />
            </div>
            <div
              key="1"
              className="parallax parallax-l _2oOw3W_end "
              style={{ "--span": 5 }}
            >
              <MediaCard
                title="They were stuck renting to freelancers. Now they serve global businesses. 2.3X growth."
                href="/case-study/ooodles"
                thumb={{
                  data: {
                    brand: {
                      accent: "#6a2cf5",
                      ink: "#17132b",
                      soft: "#ece6fe",
                      surface: "#faf8ff",
                    },
                    headline: {
                      value: "95%",
                      label: "retention",
                      context: "a year after the pivot",
                    },
                    stats: [
                      { value: "2.3X", label: "revenue growth" },
                      { value: "50%", label: "LTV growth" },
                    ],
                    highlights: [
                      "Enterprise buyers",
                      "Self-serve orders",
                      "Global IT procurement",
                    ],
                    trend: {
                      direction: "up",
                      from: "Freelancers",
                      to: "Enterprise",
                    },
                    product: {
                      name: "Ooodles",
                      icon: "cart",
                      screen: "Device order",
                    },
                  },
                  type: "graph",
                }}
                logo={{
                  src: {
                    src: "/images/clients/ooodles.webp",
                    width: 320,
                    height: 160,
                  },
                  alt: "Ooodles logo",
                }}
                aspectRatio="3 / 4"
              />
            </div>
          </div>
          <div key="5" className="parallax-trigger display-grid _2oOw3W_root">
            <div
              key="0"
              className="parallax parallax-l _2oOw3W_start _2oOw3W_centered"
              style={{ "--span": 3 }}
            >
              <figure className="row-layout m-0 gap-24 pl-24 line-left">
                <blockquote className="text-body text-color-heading m-0 B-45UG_ruleQuote">
                  I’m impressed by the work of Bonanza. Not only is the result
                  impressive, but also the professional project management,
                  attention to our feedback and creativity was top-notch
                </blockquote>
                <figcaption className="y-align-center text-align-left gap-12 text-body-s">
                  <span className="radius-pill flex-none overflow-hidden border-default B-45UG_avatar ">
                    <Image
                      src={{
                        src: "/images/people/jens-popper.webp",
                        width: 512,
                        height: 512,
                      }}
                      alt="Dr.-Ing. Jens Popper, client testimonial portrait"
                      sizes="32px"
                      className="display-block width-100 height-auto aspect-ratio-square object-fit-cover B-45UG_photo"
                    />
                  </span>
                  <div>
                    <div className="text-color-heading font-weight-heading">
                      Dr. -Ing. Jens Popper
                    </div>
                    <div className="text-color-secondary">CPO</div>
                  </div>
                </figcaption>
              </figure>
            </div>
            <div
              key="1"
              className="parallax parallax-s _2oOw3W_end "
              style={{ "--span": 8 }}
            >
              <MediaCard
                title="Their sales team demos the product. Now the website does it for them."
                href="/case-study/assemblio"
                thumb={{
                  data: {
                    brand: {
                      accent: "#7a1cf0",
                      ink: "#17152e",
                      soft: "#ebe0fd",
                      surface: "#faf7ff",
                    },
                    headline: {
                      value: "€2.1M",
                      label: "raised",
                      context: "after the new website",
                    },
                    stats: [
                      { value: "2", label: "years of growth" },
                      { value: "2", label: "months to launch" },
                    ],
                    highlights: [
                      "3D product demo",
                      "Webflow build",
                      "Design system",
                    ],
                    trend: {
                      direction: "up",
                      from: "Launch",
                      to: "2 years later",
                    },
                    product: {
                      name: "Assemblio",
                      icon: "bolt",
                      screen: "Interactive product demo",
                    },
                  },
                  type: "ui",
                }}
                logo={{
                  src: {
                    src: "/images/clients/assemblio.webp",
                    width: 361,
                    height: 160,
                  },
                  alt: "Assemblio logo",
                }}
                aspectRatio="16 / 9"
              />
            </div>
          </div>
          <div key="6" className="parallax-trigger display-grid _2oOw3W_root">
            <div
              key="0"
              className="parallax parallax-l _2oOw3W_start "
              style={{ "--span": 5 }}
            >
              <MediaCard
                title="They had high churn and a static UI. We built a one-screen app with live status logs."
                href="/case-study/probackup"
                thumb={{
                  data: {
                    brand: {
                      accent: "#3dbb7f",
                      ink: "#0b0f2e",
                      soft: "#d6f3e3",
                      surface: "#f4fbf7",
                      onAccent: "#0b0f2e",
                    },
                    headline: {
                      value: "1",
                      label: "screen",
                      context: "for every backup",
                    },
                    stats: [
                      { value: "3", label: "SaaS tools backed up" },
                      { value: "12", label: "months of partnership" },
                    ],
                    highlights: ["Airtable", "Monday.com", "ClickUp"],
                    trend: {
                      direction: "down",
                      from: "High churn",
                      to: "Lower churn",
                    },
                    product: {
                      name: "ProBackup",
                      icon: "shield",
                      screen: "Live status log",
                    },
                  },
                  type: "bento",
                }}
                logo={{
                  src: {
                    src: "/images/clients/probackup.webp",
                    width: 400,
                    height: 160,
                  },
                  alt: "ProBackup logo",
                }}
                aspectRatio="3 / 4"
              />
            </div>
            <div
              key="1"
              className="parallax parallax-s _2oOw3W_end "
              style={{ "--span": 6 }}
            >
              <MediaCard
                title="Redesigning ComX’s Onboarding to Activate New Users in Days, Not Weeks"
                href="/case-study/comx"
                thumb={{
                  data: {
                    brand: {
                      accent: "#f2a930",
                      ink: "#0a1d36",
                      soft: "#fcecd2",
                      surface: "#fdf9f2",
                      onAccent: "#0a1d36",
                    },
                    headline: {
                      value: "22",
                      label: "days to launch",
                      context: "down from 45",
                    },
                    stats: [
                      { value: "60%", label: "more engagement" },
                      { value: "50%", label: "faster launches" },
                    ],
                    highlights: [
                      "Campaign analytics",
                      "Real-time tracking",
                      "Clear metrics",
                    ],
                    trend: {
                      direction: "down",
                      from: "45 days",
                      to: "22 days",
                    },
                    product: {
                      name: "ComX",
                      icon: "calendar",
                      screen: "Campaign launch",
                    },
                  },
                  type: "graph",
                }}
                logo={{
                  src: {
                    src: "/images/clients/comx.webp",
                    width: 400,
                    height: 160,
                  },
                  alt: "ComX logo",
                }}
                aspectRatio="4 / 3"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
