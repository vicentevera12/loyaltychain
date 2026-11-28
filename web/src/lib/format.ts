import { formatEther, parseEther } from "viem";

export const shortAddress = (address?: string) =>
  address ? `${address.slice(0, 6)}…${address.slice(-4)}` : "";

export const formatInt = (value: bigint | number) => new Intl.NumberFormat("es-CL").format(value);

export function formatAvax(wei: bigint, maxDecimals = 4) {
  return Number(formatEther(wei)).toLocaleString("es-CL", { maximumFractionDigits: maxDecimals });
}

/** Lee un entero positivo escrito por el usuario ("10.000" → 10000n). */
export function parseCount(text: string): bigint | null {
  const clean = text.replace(/[.\s]/g, "");
  if (!/^\d+$/.test(clean)) return null;
  const value = BigInt(clean);
  return value > 0n ? value : null;
}

/** Lee un monto en AVAX ("0,01" o "0.01") y lo devuelve en wei. */
export function parseAvax(text: string): bigint | null {
  const clean = text.trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(clean)) return null;
  try {
    const value = parseEther(clean);
    return value > 0n ? value : null;
  } catch {
    return null;
  }
}

export function formatDate(unixSeconds: number) {
  return new Date(unixSeconds * 1000).toLocaleString("es-CL", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
