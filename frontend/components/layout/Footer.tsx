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
                  label="Build log"
                  play={false}
                />
              </div>
              <div className="y-align-center gap-12 px-16 m4U4QW_strip">
                <i className="flex-none m4U4QW_status" />
                <span className="text-mono line-height-100 m4U4QW_label">
                  LZR-LM 48×48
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
              Build log
            </span>
            <Button
              variant="link"
              size="s"
              href="https://github.com/sylesh7/LAZARUS/blob/main/backend/docs/DEVIATIONS.md"
            >
              Read
            </Button>
          </p>
        </div>
        <nav className="grid-4 grid-1-sm hP-FLq_groups" aria-label="Sitemap">
          <div key="0" className="display-grid hP-FLq_column">
            <FooterLinkGroup
              key="service"
              heading={{ label: "Protocol", href: "#services" }}
              links={[
                { label: "Agents and hosts", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#1-what-lazarus-is-technically-one-paragraph" },
                { label: "Leases and heartbeats", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#65-lease-rule-normative-implemented-in-leasets-phase-19" },
                { label: "Takeover quorum", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#phase-24--takeover-protocol-requests-approvals-shard-release" },
                { label: "Key shares", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/packages/core/src/shards.ts" },
                { label: "Encrypted memory", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#phase-22--memory-vault-epoch-keys-encrypted-checkpoints-replication" },
                { label: "Surgical Rewind", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#phase-28--surgical-rewind-provenance-taint-owner-approved" },
                { label: "Forget", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#phase-29--forget-memory-epoch-shredding----if-time-permits" },
                { label: "Owner approvals", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#phase-30--owner-control-api-passkey-touch-id--ml-dsa-87-owner-key" },
              ]}
            />
          </div>
          <div key="1" className="display-grid hP-FLq_column">
            <FooterLinkGroup
              key="capabilities"
              heading={{ label: "Contract", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/contracts/contracts/LazarusControl.sol" }}
              links={[
                { label: "LazarusControl.sol", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/contracts/contracts/LazarusControl.sol" },
                { label: "IQorePQC.sol", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/contracts/contracts/interfaces/IQorePQC.sol" },
                { label: "Contract tests", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/contracts/test/LazarusControl.test.ts" },
                { label: "Wire codec", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/packages/core/src/codec.ts" },
                { label: "Digests", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#63-digests-signed-messages" },
                { label: "ABI", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/packages/core/abi/LazarusControl.json" },
              ]}
            />
            <FooterLinkGroup
              key="industry"
              heading={{ label: "Rollup", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/services/operator/src" }}
              links={[
                { label: "lazarus-1", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/scripts/create-rollup.ts" },
                { label: "Inbox feed", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/packages/core/src/feed.ts" },
                { label: "Mirror", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/packages/core/src/mirror.ts" },
                { label: "Batcher", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/services/operator/src/batcher.ts" },
                { label: "Rebuilder", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/services/operator/src/rebuild.ts" },
                { label: "Receipts", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/packages/core/src/receipts.ts" },
                { label: "Withdrawals", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/services/operator/src/withdrawals.ts" },
              ]}
            />
          </div>
          <div key="2" className="display-grid hP-FLq_column">
            <FooterLinkGroup
              key="case-studies"
              heading={{ label: "Proofs", href: "#case-studies" }}
              links={[
                { label: "Resurrection", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#phase-25--resurrection-live-kill-the-holder-watch-the-agent-come-back" },
                { label: "LazarusControl", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/contracts/contracts/LazarusControl.sol" },
                { label: "Key shares", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/packages/core/src/shards.ts" },
                { label: "Five hosts", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#3-architecture" },
                { label: "lazarus-1", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/packages/core/src/feed.ts" },
                { label: "Receipts", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/packages/core/src/receipts.ts" },
                { label: "Watchtower", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#part-d--watchtower-p26--p27" },
                { label: "Equivocation", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/contracts/contracts/LazarusControl.sol#L251" },
                { label: "Memory vault", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#phase-22--memory-vault-epoch-keys-encrypted-checkpoints-replication" },
                { label: "Withdrawals", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/services/operator/src/withdrawals.ts" },
                { label: "Owner key", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#phase-30--owner-control-api-passkey-touch-id--ml-dsa-87-owner-key" },
                { label: "Gates", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/gates/gate.ts" },
                { label: "Evidence", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#342-evidence-pack-scriptsevidence-packts" },
              ]}
            />
          </div>
          <div key="3" className="display-grid hP-FLq_column">
            <FooterLinkGroup
              key="about-us"
              heading={{ label: "About", href: "https://github.com/sylesh7/LAZARUS" }}
              links={[]}
            />
            <FooterLinkGroup
              key="resources"
              heading={{ label: "Docs", href: "https://github.com/sylesh7/LAZARUS/tree/main/backend/docs" }}
              links={[
                { label: "Backend build document", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md" },
                { label: "Frontend", href: "https://github.com/sylesh7/LAZARUS/tree/main/frontend" },
                { label: "Runbook", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/docs/RUNBOOK.md" },
                { label: "Build log", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/docs/DEVIATIONS.md" },
                { label: "Verified chain facts", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#2-verified-facts-this-build-depends-on" },
                { label: "Architecture", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#3-architecture" },
                { label: "Wire formats", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#6-interface-control-document-icd-wire-formats" },
                { label: "Lease rule", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#65-lease-rule-normative-implemented-in-leasets-phase-19" },
                { label: "Cost table", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#appendix-b--cost-table-planning-numbers-replace-with-measured-ones" },
                { label: "Troubleshooting", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#appendix-d--troubleshooting-by-symptom" },
                { label: "Credits", href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#appendix-f--credits-and-prior-art" },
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
          <span className="font-weight-heading">LAZARUS</span>
        </AppLink>
        <p className="text-body-s">
          {"© "}
          {2026} LAZARUS · QoreChain Diana
        </p>
        <nav className="x-align-left gap-24 hP-FLq_legal" aria-label="Legal">
          <AppLink
            key="https://github.com/sylesh7/LAZARUS/blob/main/backend/docs/RUNBOOK.md"
            href="https://github.com/sylesh7/LAZARUS/blob/main/backend/docs/RUNBOOK.md"
            className="position-relative link-underline"
          >
            Runbook
          </AppLink>
          <AppLink
            key="https://github.com/sylesh7/LAZARUS/blob/main/backend/docs/DEVIATIONS.md"
            href="https://github.com/sylesh7/LAZARUS/blob/main/backend/docs/DEVIATIONS.md"
            className="position-relative link-underline"
          >
            Build log
          </AppLink>
          <AppLink
            key="https://explore.qore.network"
            href="https://explore.qore.network"
            className="position-relative link-underline"
          >
            Explorer
          </AppLink>
          <AppLink
            key="https://github.com/sylesh7/LAZARUS"
            href="https://github.com/sylesh7/LAZARUS"
            className="position-relative link-underline"
          >
            GitHub
          </AppLink>
        </nav>
      </div>
    </footer>
  );
}
