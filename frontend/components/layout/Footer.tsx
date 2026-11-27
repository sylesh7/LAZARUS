import {
  AppLink,
  Button,
  FooterLinkGroup,
  LedMatrix,
  LedStage,
} from "@/components/client";

export default function Footer() {
  return (
    <footer className="text-body-s theme-dark hP-FLq_root">
      <div className="container gap-64 display-grid hP-FLq_top">
        <div className="row-layout x-align-left gap-40">
          <LedStage reflect={true}>
            <div
              className="position-relative overflow-hidden radius-l width-fit-content m4U4QW_panel "
              data-status="on"
            >
              <div className="xy-align-center p-24 mx-12 mt-12 radius-s m4U4QW_screen">
                <LedMatrix
                  glyph="terminal"
                  label="Claude Code course"
                  play={false}
                />
              </div>
              <div className="y-align-center gap-12 px-16 m4U4QW_strip">
                <i className="flex-none m4U4QW_status" />
                <span className="text-mono line-height-100 m4U4QW_label">
                  BNZ-LM 48×48
                </span>
                <span className="y-align-center m4U4QW_pads">
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
              </div>
            </div>
          </LedStage>
          <p className="text-body-s y-align-center hP-FLq_line">
            <span className="text-color-heading font-weight-heading">
              Claude Code course
            </span>
            <Button
              variant="link"
              size="s"
              href="/resources/courses/context-engineering-claude-code"
            >
              Explore
            </Button>
          </p>
        </div>
        <nav className="grid-4 grid-1-sm hP-FLq_groups" aria-label="Sitemap">
          <div key="0" className="display-grid hP-FLq_column">
            <FooterLinkGroup
              key="/service"
              heading={{ label: "All Services", href: "/service" }}
              links={[
                { label: "AI Chief of Staff", href: "/service/ai-brain" },
                { label: "UX Innovation", href: "/service/ux-innovation" },
                { label: "Design Retainer", href: "/service/design-retainer" },
                { label: "MVP Development", href: "/service/mvp-development" },
                {
                  label: "Digital Transformation",
                  href: "/service/digital-transformation",
                },
                {
                  label: "7-Day Free Functional App",
                  href: "/service/free-functional-app",
                },
                {
                  label: "2-Week Design Sprint",
                  href: "/service/2-week-design-sprint",
                },
                {
                  label: "90-Day Digital Acceleration",
                  href: "/service/90-day-digital-acceleration",
                },
              ]}
            />
          </div>
          <div key="1" className="display-grid hP-FLq_column">
            <FooterLinkGroup
              key="/capabilities"
              heading={{ label: "Capabilities", href: "/capabilities" }}
              links={[
                { label: "Maintenance", href: "/capabilities/maintenance" },
                {
                  label: "Go live support",
                  href: "/capabilities/go-live-support",
                },
                {
                  label: "Product Management",
                  href: "/capabilities/product-management",
                },
                { label: "Development", href: "/capabilities/development" },
                { label: "UX Design", href: "/capabilities/ux-design" },
                { label: "Discovery", href: "/capabilities/discovery" },
              ]}
            />
            <FooterLinkGroup
              key="/industry"
              heading={{ label: "Industries", href: "/industry" }}
              links={[
                { label: "Finance", href: "/industry/finance" },
                { label: "Insurtech", href: "/industry/insurtech" },
                { label: "Legal", href: "/industry/legal" },
                { label: "SaaS", href: "/industry/saas" },
                { label: "Energy", href: "/industry/energy" },
                { label: "Healthcare", href: "/industry/healthcare" },
                { label: "Public Sector", href: "/industry/public-sector" },
              ]}
            />
          </div>
          <div key="2" className="display-grid hP-FLq_column">
            <FooterLinkGroup
              key="/case-studies"
              heading={{ label: "Case Studies", href: "/case-studies" }}
              links={[
                { label: "Geo Assist", href: "/case-study/geo-assist" },
                { label: "PIMA", href: "/case-study/pima" },
                { label: "Antragplus", href: "/case-study/antragplus" },
                { label: "Ooodles", href: "/case-study/ooodles" },
                { label: "BEUC", href: "/case-study/beuc" },
                { label: "ComX", href: "/case-study/comx" },
                { label: "Ostrom", href: "/case-study/ostrom" },
                { label: "ProBackup", href: "/case-study/probackup" },
                { label: "Dearest", href: "/case-study/dearest" },
                { label: "UniCredit", href: "/case-study/unicredit" },
                { label: "SmartLegal", href: "/case-study/smartlegal" },
                { label: "HomeServe", href: "/case-study/homeserve" },
                { label: "Assemblio", href: "/case-study/assemblio" },
              ]}
            />
          </div>
          <div key="3" className="display-grid hP-FLq_column">
            <FooterLinkGroup
              key="/about-us"
              heading={{ label: "About us", href: "/about-us" }}
              links={[]}
            />
            <FooterLinkGroup
              key="/resources"
              heading={{ label: "Resources", href: "/resources" }}
              links={[
                {
                  label: "Sales Closer Tool",
                  href: "/resources/tools/sales-assist",
                },
                { label: "Copy Fixer", href: "/resources/tools/copy-fixer" },
                {
                  label: "GitHub Breakouts",
                  href: "/resources/tools/github-breakouts",
                },
                {
                  label: "Claude Agents",
                  href: "/resources/guides/claude-code-team-agents",
                },
                {
                  label: "MVP Blueprint",
                  href: "/resources/guides/mvp-blueprint",
                },
                {
                  label: "Claude Skills",
                  href: "/resources/guides/claude-skills",
                },
                {
                  label: "The Operating Brain",
                  href: "/resources/know-how/operating-brain",
                },
                {
                  label: "Sitemap Architecture for 2026",
                  href: "/resources/know-how/sitemap-architecture",
                },
                {
                  label: "Design Evolution",
                  href: "/resources/know-how/design-evolution",
                },
                {
                  label: "Claude Code Course",
                  href: "/resources/courses/context-engineering-claude-code",
                },
                { label: "Blog", href: "/blog" },
              ]}
            />
          </div>
        </nav>
      </div>
      <div className="container y-align-center mt-128 pt-24 line-top hP-FLq_bottom">
        <AppLink
          href="/"
          className="y-align-center gap-12 text-color-heading hBkGBG_root "
        >
          <svg
            className="display-block flex-none hBkGBG_mark hBkGBG_m"
            viewBox="0 0 36 36"
            aria-hidden="true"
          >
            <circle
              key="6-2"
              cx={6}
              cy={2}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.61s" }}
            />
            <circle
              key="10-2"
              cx={10}
              cy={2}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.09s" }}
            />
            <circle
              key="26-2"
              cx={26}
              cy={2}
              r={1.5}
              className="hBkGBG_led hBkGBG_accent"
              style={{ "--delay": "0.78s" }}
            />
            <circle
              key="30-2"
              cx={30}
              cy={2}
              r={1.5}
              className="hBkGBG_led hBkGBG_accent"
              style={{ "--delay": "0.74s" }}
            />
            <circle
              key="2-6"
              cx={2}
              cy={6}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.17s" }}
            />
            <circle
              key="6-6"
              cx={6}
              cy={6}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.5s" }}
            />
            <circle
              key="10-6"
              cx={10}
              cy={6}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.4s" }}
            />
            <circle
              key="14-6"
              cx={14}
              cy={6}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.33s" }}
            />
            <circle
              key="22-6"
              cx={22}
              cy={6}
              r={1.5}
              className="hBkGBG_led hBkGBG_accent"
              style={{ "--delay": "0.86s" }}
            />
            <circle
              key="26-6"
              cx={26}
              cy={6}
              r={1.5}
              className="hBkGBG_led hBkGBG_accent"
              style={{ "--delay": "0.83s" }}
            />
            <circle
              key="30-6"
              cx={30}
              cy={6}
              r={1.5}
              className="hBkGBG_led hBkGBG_accent"
              style={{ "--delay": "0.8s" }}
            />
            <circle
              key="34-6"
              cx={34}
              cy={6}
              r={1.5}
              className="hBkGBG_led hBkGBG_accent"
              style={{ "--delay": "0.83s" }}
            />
            <circle
              key="2-10"
              cx={2}
              cy={10}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.07s" }}
            />
            <circle
              key="6-10"
              cx={6}
              cy={10}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.1s" }}
            />
            <circle
              key="10-10"
              cx={10}
              cy={10}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.28s" }}
            />
            <circle
              key="14-10"
              cx={14}
              cy={10}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.26s" }}
            />
            <circle
              key="22-10"
              cx={22}
              cy={10}
              r={1.5}
              className="hBkGBG_led hBkGBG_accent"
              style={{ "--delay": "0.92s" }}
            />
            <circle
              key="26-10"
              cx={26}
              cy={10}
              r={1.5}
              className="hBkGBG_led hBkGBG_accent"
              style={{ "--delay": "0.89s" }}
            />
            <circle
              key="30-10"
              cx={30}
              cy={10}
              r={1.5}
              className="hBkGBG_led hBkGBG_accent"
              style={{ "--delay": "0.85s" }}
            />
            <circle
              key="34-10"
              cx={34}
              cy={10}
              r={1.5}
              className="hBkGBG_led hBkGBG_accent"
              style={{ "--delay": "0.89s" }}
            />
            <circle
              key="2-14"
              cx={2}
              cy={14}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.22s" }}
            />
            <circle
              key="6-14"
              cx={6}
              cy={14}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.31s" }}
            />
            <circle
              key="10-14"
              cx={10}
              cy={14}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.23s" }}
            />
            <circle
              key="14-14"
              cx={14}
              cy={14}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.6s" }}
            />
            <circle
              key="26-14"
              cx={26}
              cy={14}
              r={1.5}
              className="hBkGBG_led hBkGBG_accent"
              style={{ "--delay": "0.94s" }}
            />
            <circle
              key="30-14"
              cx={30}
              cy={14}
              r={1.5}
              className="hBkGBG_led hBkGBG_accent"
              style={{ "--delay": "0.91s" }}
            />
            <circle
              key="2-18"
              cx={2}
              cy={18}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.18s" }}
            />
            <circle
              key="6-18"
              cx={6}
              cy={18}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.55s" }}
            />
            <circle
              key="10-18"
              cx={10}
              cy={18}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.38s" }}
            />
            <circle
              key="14-18"
              cx={14}
              cy={18}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.08s" }}
            />
            <circle
              key="2-22"
              cx={2}
              cy={22}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.09s" }}
            />
            <circle
              key="6-22"
              cx={6}
              cy={22}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.15s" }}
            />
            <circle
              key="10-22"
              cx={10}
              cy={22}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.12s" }}
            />
            <circle
              key="14-22"
              cx={14}
              cy={22}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.55s" }}
            />
            <circle
              key="26-22"
              cx={26}
              cy={22}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.47s" }}
            />
            <circle
              key="30-22"
              cx={30}
              cy={22}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.62s" }}
            />
            <circle
              key="2-26"
              cx={2}
              cy={26}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.64s" }}
            />
            <circle
              key="6-26"
              cx={6}
              cy={26}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.55s" }}
            />
            <circle
              key="10-26"
              cx={10}
              cy={26}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.08s" }}
            />
            <circle
              key="14-26"
              cx={14}
              cy={26}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.07s" }}
            />
            <circle
              key="22-26"
              cx={22}
              cy={26}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.11s" }}
            />
            <circle
              key="26-26"
              cx={26}
              cy={26}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.21s" }}
            />
            <circle
              key="30-26"
              cx={30}
              cy={26}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.14s" }}
            />
            <circle
              key="34-26"
              cx={34}
              cy={26}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.46s" }}
            />
            <circle
              key="2-30"
              cx={2}
              cy={30}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.13s" }}
            />
            <circle
              key="6-30"
              cx={6}
              cy={30}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.12s" }}
            />
            <circle
              key="10-30"
              cx={10}
              cy={30}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.6s" }}
            />
            <circle
              key="14-30"
              cx={14}
              cy={30}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.38s" }}
            />
            <circle
              key="18-30"
              cx={18}
              cy={30}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.53s" }}
            />
            <circle
              key="22-30"
              cx={22}
              cy={30}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.28s" }}
            />
            <circle
              key="26-30"
              cx={26}
              cy={30}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.51s" }}
            />
            <circle
              key="30-30"
              cx={30}
              cy={30}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.09s" }}
            />
            <circle
              key="34-30"
              cx={34}
              cy={30}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.56s" }}
            />
            <circle
              key="6-34"
              cx={6}
              cy={34}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.64s" }}
            />
            <circle
              key="10-34"
              cx={10}
              cy={34}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.18s" }}
            />
            <circle
              key="14-34"
              cx={14}
              cy={34}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.2s" }}
            />
            <circle
              key="18-34"
              cx={18}
              cy={34}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.07s" }}
            />
            <circle
              key="22-34"
              cx={22}
              cy={34}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.1s" }}
            />
            <circle
              key="26-34"
              cx={26}
              cy={34}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.41s" }}
            />
            <circle
              key="30-34"
              cx={30}
              cy={34}
              r={1.5}
              className="hBkGBG_led"
              style={{ "--delay": "0.58s" }}
            />
          </svg>
          <span className="font-weight-heading">Bonanza Studios</span>
        </AppLink>
        <p className="text-body-s">
          {"© "}
          {2026} Bonanza Studios, Berlin
        </p>
        <nav className="x-align-left gap-24 hP-FLq_legal" aria-label="Legal">
          <AppLink
            key="/imprint"
            href="/imprint"
            className="position-relative link-underline"
          >
            Imprint
          </AppLink>
          <AppLink
            key="/privacy-policy"
            href="/privacy-policy"
            className="position-relative link-underline"
          >
            Privacy policy
          </AppLink>
          <AppLink
            key="/terms-of-service"
            href="/terms-of-service"
            className="position-relative link-underline"
          >
            Terms of Service
          </AppLink>
          <AppLink
            key="https://www.linkedin.com/in/behradmirafshar/"
            href="https://www.linkedin.com/in/behradmirafshar/"
            className="position-relative link-underline"
          >
            LinkedIn
          </AppLink>
        </nav>
      </div>
    </footer>
  );
}
