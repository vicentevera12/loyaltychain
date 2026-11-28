import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

// Despliega LoyaltyChain. La cuenta que despliega queda como administradora.
export default buildModule("LoyaltyChainModule", (m) => {
  const loyalty = m.contract("LoyaltyChain");
  return { loyalty };
});
