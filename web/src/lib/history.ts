import { decodeEventLog, type DecodeEventLogReturnType, type Hex } from "viem";
import { loyaltyAbi } from "./abi";
import { CONTRACT_ADDRESS, DEPLOY_BLOCK } from "./config";

// El RPC público de Fuji solo entrega eventos de 100 bloques por consulta,
// así que el historial se lee desde la API pública de Snowtrace (Routescan).
const LOGS_API = "https://api.routescan.io/v2/network/testnet/evm/43113/etherscan/api";

type RawLog = {
  topics: (Hex | null)[];
  data: string;
  timeStamp: string;
  transactionHash: Hex;
};

export type HistoryEntry = {
  key: string;
  txHash: Hex;
  timestamp: number;
  event: DecodeEventLogReturnType<typeof loyaltyAbi>;
};

export async function fetchHistory(): Promise<HistoryEntry[]> {
  if (!CONTRACT_ADDRESS) return [];
  const url =
    `${LOGS_API}?module=logs&action=getLogs&address=${CONTRACT_ADDRESS}` +
    `&fromBlock=${DEPLOY_BLOCK}&toBlock=latest` +
    // La API guarda respuestas en caché: este parámetro fuerza datos frescos.
    `&t=${Date.now()}`;
  const response = await fetch(url, { cache: "no-store" });
  const json = (await response.json()) as { status: string; message: string; result: RawLog[] | string };

  if (json.status !== "1" || !Array.isArray(json.result)) {
    if (/no records/i.test(json.message)) return [];
    throw new Error("No se pudo leer el historial desde Snowtrace.");
  }

  const entries: HistoryEntry[] = [];
  json.result.forEach((log, i) => {
    try {
      const topics = log.topics.filter((t): t is Hex => !!t);
      const event = decodeEventLog({
        abi: loyaltyAbi,
        topics: topics as [Hex, ...Hex[]],
        data: (log.data && log.data !== "0x" ? log.data : "0x") as Hex,
      });
      entries.push({
        key: `${log.transactionHash}-${i}`,
        txHash: log.transactionHash,
        timestamp: Number(BigInt(log.timeStamp)),
        event,
      });
    } catch {
      // Evento que no pertenece al ABI: se ignora.
    }
  });
  return entries.reverse(); // lo más reciente primero
}
