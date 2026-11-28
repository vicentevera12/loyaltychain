import { getAddress, isAddress, type Address } from "viem";

// Datos públicos de configuración (vienen de .env.local o de Vercel).
const rawAddress = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS ?? "";

export const CONTRACT_ADDRESS: Address | undefined = isAddress(rawAddress)
  ? getAddress(rawAddress)
  : undefined;

export const CHAIN_ID = Number(process.env.NEXT_PUBLIC_CHAIN_ID || 43113);

/** Bloque en que se desplegó el contrato: el historial parte desde aquí. */
export const DEPLOY_BLOCK = BigInt(process.env.NEXT_PUBLIC_DEPLOY_BLOCK || "0");

export const SNOWTRACE_URL = "https://testnet.snowtrace.io";
export const txUrl = (hash: string) => `${SNOWTRACE_URL}/tx/${hash}`;
export const addressUrl = (address: string) => `${SNOWTRACE_URL}/address/${address}`;

/** Cuentas de la demo, para mostrar nombres en vez de direcciones 0x. */
export const DEMO_ACCOUNTS: readonly { name: string; address: Address }[] = [
  { name: "Admin", address: "0x83fD4094f7B0705e0920685cdEC6Cd9eA334BFe3" },
  { name: "Cafetería", address: "0x4be394E4E28403060D0cFa291c09A39516287dC5" },
  { name: "Cliente A", address: "0xCbD7B684B39CccB82e5129E1AF10B51dF49C1CC3" },
  { name: "Cliente B", address: "0xe32b62a333ea6e3f6fC248C384033bb23880C1B9" },
];
