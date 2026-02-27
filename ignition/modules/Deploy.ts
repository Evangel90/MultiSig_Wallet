// This setup uses Hardhat Ignition to manage smart contract deployments.
// Learn more about it at https://v2.hardhat.org/ignition

import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const DeployModule = buildModule("ERC721", (m) => {

  const multisigFactory = m.contract("MultisigFactory");

  return { multisigFactory };
});

export default DeployModule;
