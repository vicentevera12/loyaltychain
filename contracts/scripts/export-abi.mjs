// Copia el ABI de LoyaltyChain a la web (web/src/lib/abi.ts).
// Uso: npx hardhat build && node scripts/export-abi.mjs
import { readFileSync, writeFileSync } from "node:fs";

const artifact = JSON.parse(
  readFileSync(new URL("../artifacts/contracts/LoyaltyChain.sol/LoyaltyChain.json", import.meta.url), "utf8"),
);
const out = new URL("../../web/src/lib/abi.ts", import.meta.url);
writeFileSync(
  out,
  "// Archivo generado por contracts/scripts/export-abi.mjs: no editar a mano.\n" +
    `export const loyaltyAbi = ${JSON.stringify(artifact.abi, null, 2)} as const;\n`,
);
console.log("ABI exportado a", out.pathname);
