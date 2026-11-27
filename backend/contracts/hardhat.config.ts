import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";

const config: HardhatUserConfig = {
  solidity: {
    version: "0.8.24",
    settings: {
      optimizer: { enabled: true, runs: 200 },
      viaIR: true, // ML-DSA-sized calldata + many locals: avoid "stack too deep"
    },
  },
  networks: {
    hardhat: { chainId: 31337, allowUnlimitedContractSize: false },
  },
  mocha: { timeout: 120_000 },
};

export default config;
