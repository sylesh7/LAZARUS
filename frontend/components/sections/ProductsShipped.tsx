import { Fragment } from "react";
import Image from "next/image";
import { AppLink, DarkEdge, ShippedCard } from "@/components/client";

export default function ProductsShipped() {
  return (
    <div className="q_WVRa_root" data-dark-section="">
      <DarkEdge side="top" className="q_WVRa_top" />
      <div className="theme-dark ">
        <section className="section" data-display="OURS">
          <div className="container column-layout y-align-center gap-128 VIkmZq_layout">
            <ShippedCard value={3} suffix="" label="Of 5 shares rebuild the key" />
            <div className="row-layout mb-64 absj9q_root ">
              <h2 className="absj9q_title">
                Signed first. Settled first.{" "}
                <span className="text-color-secondary display-block">
                  Proofs, not promises.
                </span>
              </h2>
              <p className="text-body-l">
                Every heartbeat, approval and takeover is a signed post on lazarus-1
                or a call to LazarusControl, with a transaction you can open.
              </p>
            </div>
          </div>
        </section>
        <div
          className="RwLHhG_pin"
          style={{ "--pin-screens": 2.9866666666666672 }}
        >
          <section className="section RwLHhG_scene" data-display="TRUST">
            <div className="container display-grid align-items-center RwLHhG_layout">
              <h2 className="mb-0">
                <Fragment key="0">Built on a</Fragment>
                <Fragment key="1">
                  {" "}
                  <br />
                  post-quantum stack
                </Fragment>
              </h2>
              <div className="gap-40 align-items-center RwLHhG_field">
                <AppLink
                  key="qorechain"
                  href="https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#2-verified-facts-this-build-depends-on"
                  className="display-block RwLHhG_item"
                  style={{
                    "--drift-x": "8.3%",
                    "--drift-from": "54.2cqh",
                    "--drift-to": "-196.2cqh",
                    zIndex: 2,
                  }}
                >
                  <Image
                    className="width-auto display-block object-fit-contain filter-logo RwLHhG_logo"
                    src="/images/lazarus/wm-qorechain.webp"
                    alt="QoreChain"
                    width={332}
                    height={160}
                    sizes="(max-width: 767px) 128px, 200px"
                  />
                </AppLink>
                <AppLink
                  key="diana"
                  href="https://github.com/sylesh7/LAZARUS/blob/main/backend/docs/RUNBOOK.md"
                  className="display-block RwLHhG_item"
                  style={{
                    "--drift-x": "52.1%",
                    "--drift-from": "67.3cqh",
                    "--drift-to": "-219.6cqh",
                    zIndex: 4,
                  }}
                >
                  <Image
                    className="width-auto display-block object-fit-contain filter-logo RwLHhG_logo"
                    src="/images/lazarus/wm-diana.webp"
                    alt="Diana testnet"
                    width={435}
                    height={160}
                    sizes="(max-width: 767px) 128px, 200px"
                  />
                </AppLink>
                <span
                  key="qledger"
                  className="display-block RwLHhG_item"
                  style={{
                    "--drift-x": "7.4%",
                    "--drift-from": "81.0cqh",
                    "--drift-to": "-217.2cqh",
                    zIndex: 5,
                  }}
                >
                  <Image
                    className="width-auto display-block object-fit-contain filter-logo RwLHhG_logo"
                    src="/images/lazarus/wm-qledger.webp"
                    alt="qledger-v1"
                    width={344}
                    height={160}
                    sizes="(max-width: 767px) 128px, 200px"
                  />
                </span>
                <AppLink
                  key="ml-dsa-87"
                  href="https://github.com/sylesh7/LAZARUS/blob/main/backend/packages/core/src/pq.ts"
                  className="display-block RwLHhG_item"
                  style={{
                    "--drift-x": "56.0%",
                    "--drift-from": "85.2cqh",
                    "--drift-to": "-153.5cqh",
                    zIndex: 2,
                  }}
                >
                  <Image
                    className="width-auto display-block object-fit-contain filter-logo RwLHhG_logo"
                    src="/images/lazarus/wm-ml-dsa-87.webp"
                    alt="ML-DSA-87"
                    width={357}
                    height={160}
                    sizes="(max-width: 767px) 128px, 200px"
                  />
                </AppLink>
                <span
                  key="ml-dsa-44"
                  className="display-block RwLHhG_item"
                  style={{
                    "--drift-x": "2.2%",
                    "--drift-from": "109.0cqh",
                    "--drift-to": "-199.4cqh",
                    zIndex: 6,
                  }}
                >
                  <Image
                    className="width-auto display-block object-fit-contain filter-logo RwLHhG_logo"
                    src="/images/lazarus/wm-ml-dsa-44.webp"
                    alt="ML-DSA-44"
                    width={363}
                    height={160}
                    sizes="(max-width: 767px) 128px, 200px"
                  />
                </span>
                <span
                  key="ml-kem-1024"
                  className="display-block RwLHhG_item"
                  style={{
                    "--drift-x": "51.0%",
                    "--drift-from": "120.0cqh",
                    "--drift-to": "-178.1cqh",
                    zIndex: 5,
                  }}
                >
                  <Image
                    className="width-auto display-block object-fit-contain filter-logo RwLHhG_logo"
                    src="/images/lazarus/wm-ml-kem-1024.webp"
                    alt="ML-KEM-1024"
                    width={438}
                    height={160}
                    sizes="(max-width: 767px) 128px, 200px"
                  />
                </span>
                <AppLink
                  key="qoreseal"
                  href="https://github.com/sylesh7/LAZARUS/blob/main/backend/packages/core/src/seal.ts"
                  className="display-block RwLHhG_item"
                  style={{
                    "--drift-x": "2.6%",
                    "--drift-from": "113.4cqh",
                    "--drift-to": "-114.3cqh",
                    zIndex: 1,
                  }}
                >
                  <Image
                    className="width-auto display-block object-fit-contain filter-logo RwLHhG_logo"
                    src="/images/lazarus/wm-qoreseal.webp"
                    alt="QoreSeal"
                    width={290}
                    height={160}
                    sizes="(max-width: 767px) 128px, 200px"
                  />
                </AppLink>
                <AppLink
                  key="x25519"
                  href="https://github.com/sylesh7/LAZARUS/blob/main/backend/packages/core/src/seal.ts"
                  className="display-block RwLHhG_item"
                  style={{
                    "--drift-x": "51.8%",
                    "--drift-from": "146.3cqh",
                    "--drift-to": "-152.7cqh",
                    zIndex: 5,
                  }}
                >
                  <Image
                    className="width-auto display-block object-fit-contain filter-logo RwLHhG_logo"
                    src="/images/lazarus/wm-x25519.webp"
                    alt="X25519"
                    width={241}
                    height={160}
                    sizes="(max-width: 767px) 128px, 200px"
                  />
                </AppLink>
                <AppLink
                  key="shamir"
                  href="https://github.com/sylesh7/LAZARUS/blob/main/backend/packages/core/src/shards.ts"
                  className="display-block RwLHhG_item"
                  style={{
                    "--drift-x": "11.1%",
                    "--drift-from": "151.5cqh",
                    "--drift-to": "-126.0cqh",
                    zIndex: 4,
                  }}
                >
                  <Image
                    className="width-auto display-block object-fit-contain filter-logo RwLHhG_logo"
                    src="/images/lazarus/wm-shamir.webp"
                    alt="Shamir 3-of-5"
                    width={343}
                    height={160}
                    sizes="(max-width: 767px) 128px, 200px"
                  />
                </AppLink>
                <span
                  key="pqcverify"
                  className="display-block RwLHhG_item"
                  style={{
                    "--drift-x": "53.6%",
                    "--drift-from": "175.3cqh",
                    "--drift-to": "-130.7cqh",
                    zIndex: 5,
                  }}
                >
                  <Image
                    className="width-auto display-block object-fit-contain filter-logo RwLHhG_logo"
                    src="/images/lazarus/wm-pqcverify.webp"
                    alt="pqcVerify"
                    width={320}
                    height={160}
                    sizes="(max-width: 767px) 128px, 200px"
                  />
                </span>
                <AppLink
                  key="pqckeystatus"
                  href="https://github.com/sylesh7/LAZARUS/blob/main/backend/contracts/contracts/interfaces/IQorePQC.sol"
                  className="display-block RwLHhG_item"
                  style={{
                    "--drift-x": "3.9%",
                    "--drift-from": "147.0cqh",
                    "--drift-to": "-67.1cqh",
                    zIndex: 0,
                  }}
                >
                  <Image
                    className="width-auto display-block object-fit-contain filter-logo RwLHhG_logo"
                    src="/images/lazarus/wm-pqckeystatus.webp"
                    alt="pqcKeyStatus"
                    width={453}
                    height={160}
                    sizes="(max-width: 767px) 128px, 200px"
                  />
                </AppLink>
                <span
                  key="solidity"
                  className="display-block RwLHhG_item"
                  style={{
                    "--drift-x": "52.3%",
                    "--drift-from": "204.3cqh",
                    "--drift-to": "-106.4cqh",
                    zIndex: 6,
                  }}
                >
                  <Image
                    className="width-auto display-block object-fit-contain filter-logo RwLHhG_logo"
                    src="/images/lazarus/wm-solidity.webp"
                    alt="Solidity"
                    width={254}
                    height={160}
                    sizes="(max-width: 767px) 128px, 200px"
                  />
                </span>
                <AppLink
                  key="hardhat"
                  href="https://github.com/sylesh7/LAZARUS/blob/main/backend/contracts/hardhat.config.ts"
                  className="display-block RwLHhG_item"
                  style={{
                    "--drift-x": "3.7%",
                    "--drift-from": "167.4cqh",
                    "--drift-to": "-49.9cqh",
                    zIndex: 0,
                  }}
                >
                  <Image
                    className="width-auto display-block object-fit-contain filter-logo RwLHhG_logo"
                    src="/images/lazarus/wm-hardhat.webp"
                    alt="Hardhat"
                    width={267}
                    height={160}
                    sizes="(max-width: 767px) 128px, 200px"
                  />
                </AppLink>
                <AppLink
                  key="viem"
                  href="https://github.com/sylesh7/LAZARUS/blob/main/backend/packages/core/src/evm.ts"
                  className="display-block RwLHhG_item"
                  style={{
                    "--drift-x": "55.3%",
                    "--drift-from": "271.5cqh",
                    "--drift-to": "-107.9cqh",
                    zIndex: 10,
                  }}
                >
                  <Image
                    className="width-auto display-block object-fit-contain filter-logo RwLHhG_logo"
                    src="/images/lazarus/wm-viem.webp"
                    alt="viem"
                    width={163}
                    height={160}
                    sizes="(max-width: 767px) 128px, 200px"
                  />
                </AppLink>
                <AppLink
                  key="typescript"
                  href="https://github.com/sylesh7/LAZARUS/blob/main/backend/packages/core/src"
                  className="display-block RwLHhG_item"
                  style={{
                    "--drift-x": "8.0%",
                    "--drift-from": "222.4cqh",
                    "--drift-to": "-52.3cqh",
                    zIndex: 4,
                  }}
                >
                  <Image
                    className="width-auto display-block object-fit-contain filter-logo RwLHhG_logo"
                    src="/images/lazarus/wm-typescript.webp"
                    alt="TypeScript"
                    width={357}
                    height={160}
                    sizes="(max-width: 767px) 128px, 200px"
                  />
                </AppLink>
                <AppLink
                  key="node"
                  href="https://github.com/sylesh7/LAZARUS/blob/main/backend/package.json"
                  className="display-block RwLHhG_item"
                  style={{
                    "--drift-x": "58.3%",
                    "--drift-from": "254.5cqh",
                    "--drift-to": "-50.2cqh",
                    zIndex: 5,
                  }}
                >
                  <Image
                    className="width-auto display-block object-fit-contain filter-logo RwLHhG_logo"
                    src="/images/lazarus/wm-node.webp"
                    alt="Node.js 22"
                    width={335}
                    height={160}
                    sizes="(max-width: 767px) 128px, 200px"
                  />
                </AppLink>
                <span
                  key="nextjs"
                  className="display-block RwLHhG_item"
                  style={{
                    "--drift-x": "5.1%",
                    "--drift-from": "228.8cqh",
                    "--drift-to": "-21.4cqh",
                    zIndex: 2,
                  }}
                >
                  <Image
                    className="width-auto display-block object-fit-contain filter-logo RwLHhG_logo"
                    src="/images/lazarus/wm-nextjs.webp"
                    alt="Next.js"
                    width={233}
                    height={160}
                    sizes="(max-width: 767px) 128px, 200px"
                  />
                </span>
                <span
                  key="claude"
                  className="display-block RwLHhG_item"
                  style={{
                    "--drift-x": "50.7%",
                    "--drift-from": "276.3cqh",
                    "--drift-to": "-22.1cqh",
                    zIndex: 5,
                  }}
                >
                  <Image
                    className="width-auto display-block object-fit-contain filter-logo RwLHhG_logo"
                    src="/images/lazarus/wm-claude.webp"
                    alt="Claude"
                    width={230}
                    height={160}
                    sizes="(max-width: 767px) 128px, 200px"
                  />
                </span>
                <AppLink
                  key="webauthn"
                  href="https://github.com/sylesh7/LAZARUS"
                  className="display-block RwLHhG_item"
                  style={{
                    "--drift-x": "6.9%",
                    "--drift-from": "248.2cqh",
                    "--drift-to": "1.1cqh",
                    zIndex: 2,
                  }}
                >
                  <Image
                    className="width-auto display-block object-fit-contain filter-logo RwLHhG_logo"
                    src="/images/lazarus/wm-webauthn.webp"
                    alt="WebAuthn"
                    width={337}
                    height={160}
                    sizes="(max-width: 767px) 128px, 200px"
                  />
                </AppLink>
                <AppLink
                  key="fastify"
                  href="https://github.com/sylesh7/LAZARUS"
                  className="display-block RwLHhG_item"
                  style={{
                    "--drift-x": "51.8%",
                    "--drift-from": "318.5cqh",
                    "--drift-to": "1.0cqh",
                    zIndex: 6,
                  }}
                >
                  <Image
                    className="width-auto display-block object-fit-contain filter-logo RwLHhG_logo"
                    src="/images/lazarus/wm-fastify.webp"
                    alt="Fastify"
                    width={235}
                    height={160}
                    sizes="(max-width: 767px) 128px, 200px"
                  />
                </AppLink>
                <span
                  key="vitest"
                  className="display-block RwLHhG_item"
                  style={{
                    "--drift-x": "3.1%",
                    "--drift-from": "378.2cqh",
                    "--drift-to": "9.1cqh",
                    zIndex: 9,
                  }}
                >
                  <Image
                    className="width-auto display-block object-fit-contain filter-logo RwLHhG_logo"
                    src="/images/lazarus/wm-vitest.webp"
                    alt="Vitest"
                    width={204}
                    height={160}
                    sizes="(max-width: 767px) 128px, 200px"
                  />
                </span>
                <span
                  key="sha3"
                  className="display-block RwLHhG_item"
                  style={{
                    "--drift-x": "54.2%",
                    "--drift-from": "363.9cqh",
                    "--drift-to": "27.4cqh",
                    zIndex: 7,
                  }}
                >
                  <Image
                    className="width-auto display-block object-fit-contain filter-logo RwLHhG_logo"
                    src="/images/lazarus/wm-sha3.webp"
                    alt="SHA3-256"
                    width={319}
                    height={160}
                    sizes="(max-width: 767px) 128px, 200px"
                  />
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>
      <DarkEdge side="bottom" className="q_WVRa_bottom" />
    </div>
  );
}
