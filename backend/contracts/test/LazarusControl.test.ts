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
