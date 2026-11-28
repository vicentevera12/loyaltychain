import hardhatToolboxViemPlugin from "@nomicfoundation/hardhat-toolbox-viem";
import { configVariable, defineConfig } from "hardhat/config";

export default defineConfig({
  plugins: [hardhatToolboxViemPlugin],
  solidity: {
    profiles: {
      default: {
        version: "0.8.39",
        // "cancun" es una versión de la EVM que Avalanche C-Chain soporta.
        settings: { evmVersion: "cancun" },
      },
      production: {
        version: "0.8.39",
        settings: {
          evmVersion: "cancun",
          optimizer: { enabled: true, runs: 200 },
        },
      },
    },
  },
  // Snowtrace (testnet) verifica contratos con la API de Routescan.
  // La API key "verifyContract" es pública: Routescan no exige una propia.
  chainDescriptors: {
    43113: {
      name: "Avalanche Fuji",
      blockExplorers: {
        etherscan: {
          name: "Snowtrace",
          url: "https://testnet.snowtrace.io",
          apiUrl: "https://api.routescan.io/v2/network/testnet/evm/43113/etherscan",
        },
      },
    },
  },
  verify: {
    etherscan: { apiKey: "verifyContract" },
  },
  networks: {
    // Red de pruebas de Avalanche (Fuji C-Chain). Mainnet sería 43114: NO usar.
    fuji: {
      type: "http",
      chainType: "l1",
      chainId: 43113,
      url: "https://api.avax-test.network/ext/bc/C/rpc",
      // La clave privada NUNCA va escrita aquí. Se guarda cifrada con:
      //   npx hardhat keystore set FUJI_PRIVATE_KEY
      accounts: [configVariable("FUJI_PRIVATE_KEY")],
    },
  },
});
