"use client";

import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import type { ContractFunctionArgs, ContractFunctionName, Hash, TransactionReceipt } from "viem";
import { useConnection, usePublicClient, useWriteContract } from "wagmi";
import { loyaltyAbi } from "@/lib/abi";
import { CONTRACT_ADDRESS, txUrl } from "@/lib/config";
import { friendlyError } from "@/lib/errors";

type WriteName = ContractFunctionName<typeof loyaltyAbi, "nonpayable" | "payable">;

/** Una llamada al contrato que escribe (cambia algo y cuesta una comisión). */
export type TxRequest<F extends WriteName = WriteName> = {
  functionName: F;
  args: ContractFunctionArgs<typeof loyaltyAbi, "nonpayable" | "payable", F>;
  value?: bigint;
};

type TxEntry = {
  id: number;
  label: string;
  status: "wallet" | "pending" | "success" | "error";
  hash?: Hash;
  error?: string;
};

type TxContext = {
  /** Simula, pide la firma en la wallet, espera la confirmación y refresca los datos. */
  run: <F extends WriteName>(label: string, request: TxRequest<F>) => Promise<TransactionReceipt | null>;
  busy: boolean;
};

const Context = createContext<TxContext | null>(null);

export function useTx() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("useTx debe usarse dentro de TxProvider");
  return ctx;
}

export function TxProvider({ children }: { children: ReactNode }) {
  const { address } = useConnection();
  const publicClient = usePublicClient();
  const { mutateAsync: writeContract } = useWriteContract();
  const queryClient = useQueryClient();
  const [entries, setEntries] = useState<TxEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const nextId = useRef(0);

  const update = (id: number, patch: Partial<TxEntry>) =>
    setEntries((list) => list.map((e) => (e.id === id ? { ...e, ...patch } : e)));

  const run = useCallback(
    async <F extends WriteName>(label: string, request: TxRequest<F>) => {
      const id = ++nextId.current;
      setEntries((list) => [{ id, label, status: "wallet" as const }, ...list].slice(0, 4));
      setBusy(true);
      try {
        if (!publicClient || !address || !CONTRACT_ADDRESS) throw new Error("Conecta tu wallet primero.");

        // 1. Simular: si el contrato la rechazaría, avisamos antes de pedir la firma.
        const { request: prepared } = await publicClient.simulateContract({
          address: CONTRACT_ADDRESS,
          abi: loyaltyAbi,
          account: address,
          functionName: request.functionName,
          args: request.args,
          value: request.value,
        } as unknown as Parameters<typeof publicClient.simulateContract>[0]);

        // 2. Firmar en la wallet y enviar.
        const hash = await writeContract(prepared as unknown as Parameters<typeof writeContract>[0]);
        update(id, { status: "pending", hash });

        // 3. Esperar a que la red la confirme.
        const receipt = await publicClient.waitForTransactionReceipt({ hash });
        if (receipt.status !== "success") throw new Error("La red rechazó la transacción.");
        update(id, { status: "success" });
        await queryClient.invalidateQueries();
        return receipt;
      } catch (error) {
        update(id, { status: "error", error: friendlyError(error) });
        return null;
      } finally {
        setBusy(false);
      }
    },
    [address, publicClient, queryClient, writeContract],
  );

  return (
    <Context.Provider value={{ run, busy }}>
      {children}
      <TxToasts entries={entries} onClose={(id) => setEntries((l) => l.filter((e) => e.id !== id))} />
    </Context.Provider>
  );
}

const STATUS: Record<TxEntry["status"], { icon: string; text: string; tone: string }> = {
  wallet: { icon: "✍️", text: "Confirma en tu wallet…", tone: "border-amber-300 bg-amber-50" },
  pending: { icon: "⏳", text: "Enviada, esperando confirmación…", tone: "border-sky-300 bg-sky-50" },
  success: { icon: "✅", text: "Confirmada en Avalanche Fuji", tone: "border-emerald-300 bg-emerald-50" },
  error: { icon: "⚠️", text: "No se realizó", tone: "border-red-300 bg-red-50" },
};

function TxToasts({ entries, onClose }: { entries: TxEntry[]; onClose: (id: number) => void }) {
  if (entries.length === 0) return null;
  return (
    <div className="fixed right-4 bottom-4 z-50 flex w-[22rem] max-w-[calc(100vw-2rem)] flex-col gap-2">
      {entries.map((e) => {
        const s = STATUS[e.status];
        return (
          <div key={e.id} className={`rounded-xl border p-3 text-sm shadow-lg ${s.tone}`}>
            <div className="flex items-start justify-between gap-2">
              <p className="font-semibold">
                {s.icon} {e.label}
              </p>
              <button
                onClick={() => onClose(e.id)}
                className="text-zinc-500 hover:text-zinc-900"
                aria-label="Cerrar"
              >
                ×
              </button>
            </div>
            <p className="mt-1 text-zinc-700">{e.error ?? s.text}</p>
            {e.hash && (
              <a
                href={txUrl(e.hash)}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-block font-mono text-xs text-brand underline"
              >
                {e.hash.slice(0, 10)}…{e.hash.slice(-6)} · Ver en Snowtrace ↗
              </a>
            )}
          </div>
        );
      })}
    </div>
  );
}
