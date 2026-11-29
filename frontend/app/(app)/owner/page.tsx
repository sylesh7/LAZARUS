"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { bytesToHex } from "viem";
import { api } from "@/lib/api";
import { checkSupport, createOwnerPasskey, PasskeyError } from "@/lib/passkey";
import { ownerKeyFromPrf, ownerKeyHash, popDigest, signDigest, wipe } from "@/lib/owner";
import { useOwner } from "@/hooks/useOwner";
import { Btn, Field, Hash, Note, Skeleton } from "@/components/ui";
import { Chapter, Hero, Sequence } from "@/components/ui/Layout";
import { LedReadout } from "@/components/ui/Led";

const STEPS = ["Request options from the API", "Touch ID: create the passkey", "Derive the ML-DSA-87 owner key", "Register the key with proof of possession"] as const;

export default function OwnerPage() {
  const { owner, ready, setOwner, clear } = useOwner();
  const [support, setSupport] = useState<"checking" | "ok" | PasskeyError>("checking");
  const [name, setName] = useState("");
  const [step, setStep] = useState(-1);
  const [err, setErr] = useState<string>();

  useEffect(() => {
    checkSupport().then(() => setSupport("ok"), (e) => setSupport(e as PasskeyError));
  }, []);

  const setup = async () => {
    setErr(undefined);
    try {
      setStep(0);
      const { ticket, options } = await api.registerOptions(name.trim());
      setStep(1);
      const { response, prf } = await createOwnerPasskey(options);
      setStep(2);
      const key = ownerKeyFromPrf(prf);
      new Uint8Array(prf).fill(0);
      const ownerPubkey = bytesToHex(key.publicKey);
      const popSig = signDigest(key.secretKey, popDigest(response.id));
      const localHash = ownerKeyHash(key.publicKey);
      wipe(key);
      setStep(3);
      const r = await api.registerVerify({ ticket, response, ownerPubkey, popSig });
      if (r.ownerKeyHash.toLowerCase() !== localHash.toLowerCase()) throw new Error("The API stored a different key hash. Stop and check the API version.");
      setOwner({ ownerId: r.ownerId, name: name.trim(), ownerKeyHash: r.ownerKeyHash, credentialId: response.id, createdAt: new Date().toISOString() });
      setStep(4);
    } catch (e) {
      setErr((e as Error).message);
      setStep(-1);
    }
  };

  const nameOk = /^[\p{L}\p{N} ._-]{2,40}$/u.test(name.trim());

  return (
    <>
      <title>Owner · LAZARUS</title>
      <Hero
        title="Owner"
        sub="One passkey, one post-quantum key."
        lede="Every owner action needs your fingerprint and a post-quantum signature. Both come from one passkey on this device."
        actions={owner ? <Link className="btn primary" href="/agents/new">New agent</Link> : undefined}
        side={
          <div className="readouts">
            <LedReadout
              text={owner ? "1" : "0"}
              strip="OWNER KEY"
              status={!ready ? "off" : owner ? "on" : "blink"}
              density={3}
              caption={owner ? <>This device is <b>{owner.name}</b></> : "No owner on this device yet"}
            />
          </div>
        }
      />

      <Chapter
        n={1}
        title={owner ? "This device is the owner" : "Set up this device"}
        intro={
          owner
            ? "This browser keeps only public values. Agents record the owner key hash on chain."
            : "One fingerprint creates the passkey; the browser derives the owner key from it and registers the public half."
        }
      >
        {!ready || support === "checking" ? (
          <Skeleton h={220} />
        ) : owner ? (
          <>
            <dl className="kv">
              <dt>Name</dt>
              <dd>{owner.name}</dd>
              <dt>Owner id</dt>
              <dd className="mono xs">{owner.ownerId}</dd>
              <dt>Owner key hash</dt>
              <dd>
                <Hash value={owner.ownerKeyHash} head={10} tail={8} />
              </dd>
              <dt>Passkey id</dt>
              <dd>
                <Hash value={owner.credentialId} head={10} tail={6} />
              </dd>
              <dt>Created</dt>
              <dd>{new Date(owner.createdAt).toLocaleString()}</dd>
            </dl>
            <div className="row">
              <Btn variant="danger" size="sm" onClick={() => confirm("Remove the owner record from this browser? Agents you own stay yours; set up again with the same passkey to control them.") && clear()}>
                Remove from this browser
              </Btn>
            </div>
          </>
        ) : support instanceof PasskeyError ? (
          <Note tone="bad">{support.message}</Note>
        ) : (
          <>
            <Field label="Owner name" hint="Shown on this device and in the API's owner list. 2–40 characters." htmlFor="owner-name">
              <input id="owner-name" className="input" value={name} onChange={(e) => setName(e.target.value)} disabled={step >= 0} autoComplete="off" placeholder="Your name" />
            </Field>
            {step >= 0 && (
              <ol className="steps" style={{ gridTemplateColumns: `repeat(${STEPS.length}, minmax(0, 1fr))` }}>
                {STEPS.map((s, i) => (
                  <li key={s} data-state={i < step ? "done" : i === step ? "active" : "next"}>
                    {s}
                  </li>
                ))}
              </ol>
            )}
            {err && <Note tone="bad">{err}</Note>}
            <div className="row">
              <Btn variant="signal" size="big" onClick={setup} disabled={!nameOk} busy={step >= 0 && step < 4}>
                Create owner passkey
              </Btn>
              <span className="xs dim" style={{ maxWidth: 280 }}>
                Open this page at the exact address the API expects ({typeof window !== "undefined" ? location.host : ""}).
              </span>
            </div>
          </>
        )}
      </Chapter>

      <Chapter n={2} title="What is kept where" intro="Nothing secret is stored in the browser, and the owner key never exists anywhere at rest.">
        <Sequence
          steps={[
            { name: "Device", title: "The passkey", line: "Held by this device's authenticator (Touch ID, Windows Hello). It never leaves it." },
            { name: "Browser", title: "The owner key", line: "An ML-DSA-87 key derived from the passkey's PRF output for each approval, then erased." },
            { name: "Chain", title: "Its hash", line: "Agents store keccak256 of the owner's public key. LazarusControl checks signatures against it." },
          ]}
        />
      </Chapter>

      <Chapter n={3} title="Signing an action" intro="Pause, resume, withdraw, rewind, forget and retire all go through the same five steps.">
        <Sequence
          steps={[
            { name: "Prepare", title: "A digest", line: "The API builds the action and its 32-byte digest." },
            { name: "Review", title: "You read it", line: "The dialog shows exactly what will change." },
            { name: "Touch ID", title: "Your fingerprint", line: "The digest is the WebAuthn challenge." },
            { name: "Sign", title: "ML-DSA-87", line: "The re-derived owner key signs the same digest." },
            { name: "Submit", title: "Two proofs", line: "Both signatures go to the API; hosts apply the action." },
          ]}
        />
      </Chapter>
    </>
  );
}
