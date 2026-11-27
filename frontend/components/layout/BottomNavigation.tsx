import { BottomNav } from "@/components/client";

export default function BottomNavigation() {
  return (
    <BottomNav
      nav={{
        label: "Main",
        home: { label: "Home", href: "/" },
        menus: [
          {
            id: "services",
            label: "Services",
            links: [
              {
                href: "/service/ai-brain",
                title: "AI Chief of Staff",
                description:
                  "An AI brain that puts your operation on autopilot.",
                visual: { glyph: "brain" },
              },
              {
                href: "/service/ux-innovation",
                title: "UX Innovation",
                description:
                  "Most design studios still hand you a Figma file. We use AI to design and ship products that couldn't exist before AI.",
                visual: { glyph: "rocket" },
              },
              {
                href: "/service/design-retainer",
                title: "Design Retainer",
                description:
                  "Your on-demand design department. No hiring, no overhead, just results.",
                visual: { glyph: "pen" },
              },
            ],
            all: { label: "All Services", href: "/service" },
          },
          {
            id: "case-studies",
            label: "Case studies",
            links: [
              {
                href: "/case-study/geo-assist",
                title: "Geo Assist",
                description:
                  "Three CTOs walked away from it. We shipped the POC of an AI analytics platform in 2 weeks.",
                visual: {
                  thumb: {
                    brand: {
                      accent: "#12a87a",
                      ink: "#0c2118",
                      soft: "#d4efe5",
                      surface: "#f3faf7",
                    },
                    headline: {
                      value: "2",
                      label: "weeks",
                      context: "to the POC",
                    },
                    stats: [
                      { value: "50+", label: "Shopify stores" },
                      { value: "3", label: "AI engines" },
                    ],
                    highlights: ["ChatGPT", "Perplexity", "Gemini"],
                    trend: { direction: "up", from: "Idea", to: "POC" },
                    product: {
                      name: "GEO Assist",
                      icon: "chat",
                      screen: "AI visibility",
                    },
                  },
                },
                logo: {
                  src: "/images/clients/geo-assist.webp",
                  alt: "Geo Assist logo",
                  width: 400,
                  height: 160,
                },
              },
              {
                href: "/case-study/pima",
                title: "PIMA",
                description:
                  "Complex multi-stakeholder project. Core concept validated in two weeks with officers and decision-makers in the room.",
                visual: {
                  thumb: {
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
                },
                logo: {
                  src: "/images/clients/pima.webp",
                  alt: "PIMA logo",
                  width: 400,
                  height: 160,
                },
              },
              {
                href: "/case-study/antragplus",
                title: "Antragplus",
                description:
                  "They were about to build a self-service app. Our workshops showed them they needed something completely different.",
                visual: {
                  thumb: {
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
                },
                logo: {
                  src: "/images/clients/antragplus.webp",
                  alt: "Antragplus logo",
                  width: 400,
                  height: 160,
                },
              },
              {
                href: "/case-study/ooodles",
                title: "Ooodles",
                description:
                  "They were stuck renting to freelancers. Now they serve global businesses. 2.3X growth.",
                visual: {
                  thumb: {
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
                },
                logo: {
                  src: "/images/clients/ooodles.webp",
                  alt: "Ooodles logo",
                  width: 320,
                  height: 160,
                },
              },
              {
                href: "/case-study/beuc",
                title: "BEUC",
                description:
                  "Examining the design of choice screens in the context of the Digital Markets Act",
                visual: {
                  thumb: {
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
                },
                logo: {
                  src: "/images/clients/beuc.webp",
                  alt: "BEUC logo",
                  width: 400,
                  height: 160,
                },
              },
              {
                href: "/case-study/comx",
                title: "ComX",
                description:
                  "Redesigning ComX’s Onboarding to Activate New Users in Days, Not Weeks",
                visual: {
                  thumb: {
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
                },
                logo: {
                  src: "/images/clients/comx.webp",
                  alt: "ComX logo",
                  width: 400,
                  height: 160,
                },
              },
              {
                href: "/case-study/ostrom",
                title: "Ostrom",
                description:
                  "100k+ downloads. €20M raised. Two years embedded. They just extended for another six months.",
                visual: {
                  thumb: {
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
                },
                logo: {
                  src: "/images/clients/ostrom.webp",
                  alt: "Ostrom logo",
                  width: 400,
                  height: 160,
                },
              },
              {
                href: "/case-study/probackup",
                title: "ProBackup",
                description:
                  "They had high churn and a static UI. We built a one-screen app with live status logs.",
                visual: {
                  thumb: {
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
                },
                logo: {
                  src: "/images/clients/probackup.webp",
                  alt: "ProBackup logo",
                  width: 400,
                  height: 160,
                },
              },
              {
                href: "/case-study/dearest",
                title: "Dearest",
                description:
                  "Acquired app. Months of limbo. Live on iOS and Android in 3 months.",
                visual: {
                  thumb: {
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
                },
                logo: {
                  src: "/images/clients/dearest.webp",
                  alt: "Dearest logo",
                  width: 400,
                  height: 160,
                },
              },
              {
                href: "/case-study/unicredit",
                title: "UniCredit",
                description: "We helped UniCredit validate new business idea",
                visual: {
                  thumb: {
                    brand: {
                      accent: "#c8231f",
                      ink: "#1c1414",
                      soft: "#f8dedd",
                      surface: "#fcf8f8",
                    },
                    headline: {
                      value: "1",
                      label: "month",
                      context: "to a live site",
                    },
                    stats: [
                      { value: "1", label: "landing page" },
                      { value: "0", label: "tracking cookies" },
                    ],
                    highlights: [
                      "Fractional art",
                      "Blockchain",
                      "Landing page",
                    ],
                    trend: { direction: "up", from: "Idea", to: "Validated" },
                    product: {
                      name: "UniCredit",
                      icon: "shield",
                      screen: "Fractional art ownership",
                    },
                  },
                },
                logo: {
                  src: "/images/clients/unicredit.webp",
                  alt: "UniCredit logo",
                  width: 280,
                  height: 160,
                },
              },
            ],
            all: { label: "See all case studies", href: "/case-studies" },
          },
          {
            id: "resources",
            label: "Resources",
            links: [
              {
                href: "/resources/tools",
                title: "Tools",
                description: "Free tools we built for our own work.",
                visual: { glyph: "sliders" },
              },
              {
                href: "/resources/guides",
                title: "Guides",
                description: "Ready-made setup kits to download.",
                visual: { glyph: "kit" },
              },
              {
                href: "/resources/know-how",
                title: "Know how",
                description: "In-depth articles on how we work with AI.",
                visual: { glyph: "book" },
              },
              {
                href: "/resources/courses",
                title: "Courses",
                description: "Step-by-step Claude Code training.",
                visual: { glyph: "cap" },
              },
            ],
            all: { label: "All resources", href: "/resources" },
          },
        ],
        aboutUs: { label: "About us", href: "/about-us" },
        cta: { label: "Inquire" },
        menuButton: { openLabel: "Open menu", closeLabel: "Close menu" },
      }}
    />
  );
}
