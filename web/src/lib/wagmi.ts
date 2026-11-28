import { http, createConfig, injected } from "wagmi";
import { avalancheFuji } from "wagmi/chains";

// Única red permitida: Avalanche Fuji C-Chain (Chain ID 43113).
export const config = createConfig({
  chains: [avalancheFuji],
  connectors: [injected()], // Core, MetaMask u otra wallet del navegador
  transports: {
    [avalancheFuji.id]: http("https://api.avax-test.network/ext/bc/C/rpc"),
  },
  ssr: true,
});

declare module "wagmi" {
  interface Register {
    config: typeof config;
  }
}
