import { expect } from "chai";
import { ethers } from "hardhat";
import { installMocks, fakeKey, fakeSig } from "./helpers";

const coder = ethers.AbiCoder.defaultAbiCoder();
const k256 = ethers.keccak256;
const TH = (s: string) => k256(ethers.toUtf8Bytes(s));

describe("LazarusControl — registration & bonds", () => {
  async function setup() {
    const { verify, status } = await installMocks();
    const [relayer, h0, h1, h2, h3, h4, reporter] = await ethers.getSigners();
    const hosts = [h0, h1, h2, h3, h4].map((s) => s.address);
    for (let i = 0; i < 5; i++) await status.setKey(hosts[i], fakeKey(10 + i), true);
    const C = await (await ethers.getContractFactory("LazarusControl")).deploy();
    const control = await C.getAddress();
    const ownerPk = fakeKey(99);
    const agentId = TH("agent-1");
    const wallet = TH("wallet-1");
    const reg = { agentId, hosts, threshold: 3, wallet, leaseBlocks: 15n, graceBlocks: 6n };
    return { verify, status, C, control, ownerPk, agentId, wallet, reg, hosts, signers: { relayer, h0, h1, h2, h3, h4, reporter } };
  }

  it("register digest equals an independent ethers encoding (golden cross-check)", async () => {
    const { C, control, ownerPk, reg } = await setup();
    const chainId = (await ethers.provider.getNetwork()).chainId;
    const expected = k256(
      coder.encode(
        ["bytes32", "uint256", "address", "bytes32", "bytes32", "bytes32", "uint8", "bytes32", "uint64", "uint64"],
        [TH("Lazarus/Register/v1"), chainId, control, reg.agentId, k256(ownerPk), k256(coder.encode(["address[]"], [reg.hosts])), reg.threshold, reg.wallet, reg.leaseBlocks, reg.graceBlocks],
      ),
    );
    expect(await C.digestRegister(reg, k256(ownerPk))).to.equal(expected);
  });

  it("registers with a valid owner signature; rejects replays, bad sigs, unproven hosts", async () => {
    const { verify, status, C, ownerPk, reg, hosts } = await setup();
    const d = await C.digestRegister(reg, k256(ownerPk));
    const sig = fakeSig(1);
    await expect(C.registerAgent(reg, ownerPk, sig)).to.be.revertedWithCustomError(C, "BadSignature");
    await verify.allow(ownerPk, sig, d);
    await expect(C.registerAgent(reg, ownerPk, sig)).to.emit(C, "AgentRegistered");
    const v = await C.getAgent(reg.agentId);
    expect(v.exists).to.equal(true);
    expect(v.epoch).to.equal(1n);
    expect(v.holder).to.equal(hosts[0]);
    expect(await C.ownerPubkey(reg.agentId)).to.equal(ownerPk);
    await expect(C.registerAgent(reg, ownerPk, sig)).to.be.revertedWithCustomError(C, "AgentExists");

    const reg2 = { ...reg, agentId: TH("agent-2") };
    await status.setKey(hosts[2], fakeKey(12), false);
    await expect(C.registerAgent(reg2, ownerPk, sig)).to.be.revertedWithCustomError(C, "HostKeyNotProven");
  });

  it("rejects bad host sets and thresholds", async () => {
    const { C, ownerPk, reg, hosts } = await setup();
    const sig = fakeSig(1);
    await expect(C.registerAgent({ ...reg, hosts: [hosts[0]] }, ownerPk, sig)).to.be.revertedWithCustomError(C, "BadHosts");
    await expect(C.registerAgent({ ...reg, hosts: [hosts[0], hosts[0], hosts[1]] }, ownerPk, sig)).to.be.revertedWithCustomError(C, "BadHosts");
    await expect(C.registerAgent({ ...reg, threshold: 6 }, ownerPk, sig)).to.be.revertedWithCustomError(C, "BadThreshold");
    await expect(C.registerAgent(reg, fakeKey(1).slice(0, 100), sig)).to.be.revertedWithCustomError(C, "BadOwnerKey");
  });

  it("bonds hosts; refuses non-hosts and zero value", async () => {
    const { verify, C, ownerPk, reg, hosts, signers } = await setup();
    const sig = fakeSig(1);
    await verify.allow(ownerPk, sig, await C.digestRegister(reg, k256(ownerPk)));
    await C.registerAgent(reg, ownerPk, sig);
    await expect(C.bondHost(reg.agentId, hosts[1], { value: ethers.parseEther("5") })).to.emit(C, "HostBonded");
    expect(await C.bondOf(reg.agentId, hosts[1])).to.equal(ethers.parseEther("5"));
    await expect(C.bondHost(reg.agentId, signers.reporter.address, { value: 1 })).to.be.revertedWithCustomError(C, "NotHost");
    await expect(C.bondHost(reg.agentId, hosts[1])).to.be.revertedWithCustomError(C, "NoValue");
  });
});

describe("LazarusControl — takeover", () => {
  async function registered() {
    const { verify, status } = await installMocks();
    const [relayer, h0, h1, h2, h3, h4] = await ethers.getSigners();
    const hosts = [h0, h1, h2, h3, h4].map((s) => s.address);
    const keys = hosts.map((_, i) => fakeKey(10 + i));
    for (let i = 0; i < 5; i++) await status.setKey(hosts[i], keys[i], true);
    const C = await (await ethers.getContractFactory("LazarusControl")).deploy();
    const ownerPk = fakeKey(99);
    const reg = { agentId: TH("agent-t"), hosts, threshold: 3, wallet: TH("w1"), leaseBlocks: 15n, graceBlocks: 6n };
    const osig = fakeSig(1);
    await verify.allow(ownerPk, osig, await C.digestRegister(reg, k256(ownerPk)));
    await C.registerAgent(reg, ownerPk, osig);
    const approve = async (t: any, i: number, sigSeed: number) => {
      const s = fakeSig(sigSeed);
      await verify.allow(keys[i], s, await C.digestApproval(t, hosts[i]));
      return s;
    };
    return { C, verify, status, hosts, keys, reg, approve };
  }

  it("approval digest equals an independent ethers encoding", async () => {
    const { C, hosts, reg } = await registered();
    const t = { agentId: reg.agentId, newEpoch: 2n, candidate: hosts[1], checkpoint: TH("ck"), newWallet: TH("w2") };
    const chainId = (await ethers.provider.getNetwork()).chainId;
    const expected = k256(
      coder.encode(
        ["bytes32", "uint256", "address", "bytes32", "uint64", "address", "bytes32", "bytes32", "address"],
        [TH("Lazarus/Approval/v1"), chainId, await C.getAddress(), t.agentId, t.newEpoch, t.candidate, t.checkpoint, t.newWallet, hosts[2]],
      ),
    );
    expect(await C.digestApproval(t, hosts[2])).to.equal(expected);
  });

  it("records a quorum takeover; epoch, holder, wallet, checkpoint move", async () => {
    const { C, hosts, reg, approve } = await registered();
    const t = { agentId: reg.agentId, newEpoch: 2n, candidate: hosts[1], checkpoint: TH("ck"), newWallet: TH("w2") };
    const sigs = [await approve(t, 1, 21), await approve(t, 2, 22), await approve(t, 3, 23)];
    await expect(C.recordTakeover(t, [hosts[1], hosts[2], hosts[3]], sigs)).to.emit(C, "TakeoverRecorded");
    const v = await C.getAgent(reg.agentId);
    expect(v.epoch).to.equal(2n);
    expect(v.holder).to.equal(hosts[1]);
    expect(v.wallet).to.equal(TH("w2"));
    expect(v.checkpoint).to.equal(TH("ck"));
  });

  it("fences: wrong epoch, holder as candidate, holder as approver, duplicates, too few, bad sig", async () => {
    const { C, hosts, reg, approve } = await registered();
    const t = { agentId: reg.agentId, newEpoch: 2n, candidate: hosts[1], checkpoint: TH("ck"), newWallet: TH("w2") };
    const s1 = await approve(t, 1, 21), s2 = await approve(t, 2, 22), s3 = await approve(t, 3, 23);
    await expect(C.recordTakeover({ ...t, newEpoch: 3n }, [hosts[1], hosts[2], hosts[3]], [s1, s2, s3])).to.be.revertedWithCustomError(C, "BadEpoch");
    await expect(C.recordTakeover({ ...t, candidate: hosts[0] }, [hosts[1], hosts[2], hosts[3]], [s1, s2, s3])).to.be.revertedWithCustomError(C, "CandidateIsHolder");
    const s0 = await approve(t, 0, 20);
    await expect(C.recordTakeover(t, [hosts[0], hosts[2], hosts[3]], [s0, s2, s3])).to.be.revertedWithCustomError(C, "NotHost");
    await expect(C.recordTakeover(t, [hosts[1], hosts[1], hosts[3]], [s1, s1, s3])).to.be.revertedWithCustomError(C, "DuplicateApprover");
    await expect(C.recordTakeover(t, [hosts[1], hosts[2]], [s1, s2])).to.be.revertedWithCustomError(C, "NotEnoughApprovals");
    await expect(C.recordTakeover(t, [hosts[1], hosts[2], hosts[3]], [s1, s2, fakeSig(77)])).to.be.revertedWithCustomError(C, "BadSignature");
  });

  it("first takeover for an epoch wins; the racer's identical-epoch call reverts", async () => {
    const { C, hosts, reg, approve } = await registered();
    const tB = { agentId: reg.agentId, newEpoch: 2n, candidate: hosts[1], checkpoint: TH("ck"), newWallet: TH("w2") };
    const tC = { ...tB, candidate: hosts[2], newWallet: TH("w3") };
    const sB = [await approve(tB, 1, 31), await approve(tB, 3, 32), await approve(tB, 4, 33)];
    const sC = [await approve(tC, 2, 41), await approve(tC, 3, 42), await approve(tC, 4, 43)];
    await C.recordTakeover(tB, [hosts[1], hosts[3], hosts[4]], sB);
    await expect(C.recordTakeover(tC, [hosts[2], hosts[3], hosts[4]], sC)).to.be.revertedWithCustomError(C, "BadEpoch");
  });
});

describe("LazarusControl — equivocation & retire", () => {
  async function bonded() {
    const { verify, status } = await installMocks();
    const [relayer, h0, h1, h2, h3, h4, reporter] = await ethers.getSigners();
    const hosts = [h0, h1, h2, h3, h4].map((s) => s.address);
    const keys = hosts.map((_, i) => fakeKey(10 + i));
    for (let i = 0; i < 5; i++) await status.setKey(hosts[i], keys[i], true);
    const C = await (await ethers.getContractFactory("LazarusControl")).deploy();
    const ownerPk = fakeKey(99);
    const reg = { agentId: TH("agent-e"), hosts, threshold: 3, wallet: TH("w1"), leaseBlocks: 15n, graceBlocks: 6n };
    const osig = fakeSig(1);
    await verify.allow(ownerPk, osig, await C.digestRegister(reg, k256(ownerPk)));
    await C.registerAgent(reg, ownerPk, osig);
    await C.bondHost(reg.agentId, hosts[0], { value: ethers.parseEther("10") });
    await C.bondHost(reg.agentId, hosts[1], { value: ethers.parseEther("4") });
    return { C, verify, hosts, keys, reg, reporter, ownerPk };
  }

  it("heartbeat digest equals an independent ethers encoding", async () => {
    const { C, hosts, reg } = await bonded();
    const hb = { epoch: 1n, seq: 7n, host: hosts[0], leaseUntil: 1000n, checkpoint: TH("a") };
    const chainId = (await ethers.provider.getNetwork()).chainId;
    const expected = k256(
      coder.encode(
        ["bytes32", "uint256", "address", "bytes32", "uint64", "uint64", "address", "uint64", "bytes32"],
        [TH("Lazarus/Heartbeat/v1"), chainId, await C.getAddress(), reg.agentId, hb.epoch, hb.seq, hb.host, hb.leaseUntil, hb.checkpoint],
      ),
    );
    expect(await C.digestHeartbeat(reg.agentId, hb)).to.equal(expected);
  });

  it("slashes a host for two different heartbeats at the same (epoch, seq)", async () => {
    const { C, verify, hosts, keys, reg, reporter } = await bonded();
    const x = { epoch: 1n, seq: 7n, host: hosts[0], leaseUntil: 1000n, checkpoint: TH("a") };
    const y = { ...x, checkpoint: TH("b") };
    const sx = fakeSig(51), sy = fakeSig(52);
    await verify.allow(keys[0], sx, await C.digestHeartbeat(reg.agentId, x));
    await verify.allow(keys[0], sy, await C.digestHeartbeat(reg.agentId, y));
    const before = await ethers.provider.getBalance(reporter.address);
    const tx = await C.connect(reporter).reportEquivocation(reg.agentId, x, sx, y, sy);
    const rc = await tx.wait();
    const gas = rc!.gasUsed * rc!.gasPrice;
    expect(await ethers.provider.getBalance(reporter.address)).to.equal(before + ethers.parseEther("5") - gas);
    expect(await C.slashed(reg.agentId, hosts[0])).to.equal(true);
    expect(await C.bondOf(reg.agentId, hosts[0])).to.equal(0n);
    await expect(C.connect(reporter).reportEquivocation(reg.agentId, x, sx, y, sy)).to.be.revertedWithCustomError(C, "HostSlashed");
  });

  it("refuses non-equivocations and forged signatures", async () => {
    const { C, verify, hosts, keys, reg } = await bonded();
    const x = { epoch: 1n, seq: 7n, host: hosts[0], leaseUntil: 1000n, checkpoint: TH("a") };
    const sx = fakeSig(51);
    await verify.allow(keys[0], sx, await C.digestHeartbeat(reg.agentId, x));
    await expect(C.reportEquivocation(reg.agentId, x, sx, x, sx)).to.be.revertedWithCustomError(C, "NotEquivocation");
    await expect(C.reportEquivocation(reg.agentId, x, sx, { ...x, seq: 8n }, sx)).to.be.revertedWithCustomError(C, "NotEquivocation");
    await expect(C.reportEquivocation(reg.agentId, x, sx, { ...x, checkpoint: TH("b") }, fakeSig(53))).to.be.revertedWithCustomError(C, "BadSignature");
  });

  it("retire needs the owner signature and refunds bonds", async () => {
    const { C, verify, hosts, reg, ownerPk } = await bonded();
    const sig = fakeSig(60);
    await expect(C.retire(reg.agentId, 1, sig)).to.be.revertedWithCustomError(C, "BadSignature");
    await verify.allow(ownerPk, sig, await C.digestRetire(reg.agentId, 1));
    const before = await ethers.provider.getBalance(hosts[1]);
    await expect(C.retire(reg.agentId, 1, sig)).to.emit(C, "Retired");
    expect(await ethers.provider.getBalance(hosts[1])).to.equal(before + ethers.parseEther("4"));
    await expect(C.bondHost(reg.agentId, hosts[1], { value: 1 })).to.be.revertedWithCustomError(C, "AgentRetired");
  });
});
