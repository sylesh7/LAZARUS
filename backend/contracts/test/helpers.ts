import { artifacts, ethers, network } from "hardhat";

export const VERIFY = "0x0000000000000000000000000000000000000A01";
export const STATUS = "0x0000000000000000000000000000000000000A02";

export async function installMocks() {
  for (const [name, addr] of [["MockPqcVerify", VERIFY], ["MockPqcKeyStatus", STATUS]] as const) {
    const art = await artifacts.readArtifact(name);
    await network.provider.send("hardhat_setCode", [addr, art.deployedBytecode]);
  }
  const verify = await ethers.getContractAt("MockPqcVerify", VERIFY);
  const status = await ethers.getContractAt("MockPqcKeyStatus", STATUS);
  return { verify, status };
}

export const fakeKey = (seed: number) => ethers.hexlify(new Uint8Array(2592).fill(seed));
export const fakeSig = (seed: number) => ethers.hexlify(new Uint8Array(4627).fill(seed));
