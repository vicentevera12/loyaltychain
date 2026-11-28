"use client";

import { useCallback, useMemo } from "react";
import { isAddressEqual, zeroAddress, type Address } from "viem";
import { useConnection, useReadContract, useReadContracts } from "wagmi";
import { loyaltyAbi } from "@/lib/abi";
import { CONTRACT_ADDRESS, DEMO_ACCOUNTS } from "@/lib/config";
import { shortAddress } from "@/lib/format";

const contract = { address: CONTRACT_ADDRESS ?? zeroAddress, abi: loyaltyAbi } as const;
const REFRESH_MS = 15_000;

export type Merchant = {
  id: bigint;
  wallet: Address;
  name: string;
  symbol: string;
  pointsPer1000Clp: bigint;
  active: boolean;
};
export type Mission = { id: bigint; merchantId: bigint; name: string; points: bigint; active: boolean };
export type Reward = { id: bigint; merchantId: bigint; name: string; cost: bigint; active: boolean };
export type Listing = {
  id: bigint;
  seller: Address;
  merchantId: bigint;
  amount: bigint;
  price: bigint;
  active: boolean;
};

/** Todo lo que la pantalla necesita leer del contrato, en una sola consulta. */
export function useLoyaltyData() {
  const { address } = useConnection();

  const state = useReadContracts({
    contracts: [
      { ...contract, functionName: "owner" },
      { ...contract, functionName: "getMerchants" },
      { ...contract, functionName: "getMissions" },
      { ...contract, functionName: "getRewards" },
      { ...contract, functionName: "getListings" },
    ],
    allowFailure: false,
    query: { enabled: !!CONTRACT_ADDRESS, refetchInterval: REFRESH_MS },
  });

  const [owner, rawMerchants, rawMissions, rawRewards, rawListings] = state.data ?? [];

  const merchants: Merchant[] = useMemo(
    () => (rawMerchants ?? []).map((m, i) => ({ ...m, id: BigInt(i + 1) })),
    [rawMerchants],
  );
  const missions: Mission[] = useMemo(
    () => (rawMissions ?? []).map((m, i) => ({ ...m, id: BigInt(i) })),
    [rawMissions],
  );
  const rewards: Reward[] = useMemo(
    () => (rawRewards ?? []).map((r, i) => ({ ...r, id: BigInt(i) })),
    [rawRewards],
  );
  const listings: Listing[] = useMemo(
    () => (rawListings ?? []).map((l, i) => ({ ...l, id: BigInt(i) })),
    [rawListings],
  );

  // Saldo de puntos de la cuenta conectada en cada comercio.
  const ids = merchants.map((m) => m.id);
  const balanceState = useReadContract({
    ...contract,
    functionName: "balanceOfBatch",
    args: [ids.map(() => address ?? zeroAddress), ids],
    query: { enabled: !!address && ids.length > 0, refetchInterval: REFRESH_MS },
  });
  const balances = useMemo(() => {
    const map = new Map<bigint, bigint>();
    ids.forEach((id, i) => map.set(id, balanceState.data?.[i] ?? 0n));
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [balanceState.data, merchants]);

  const isOwner = !!address && !!owner && isAddressEqual(address, owner);
  const myMerchant = address ? merchants.find((m) => isAddressEqual(m.wallet, address)) : undefined;
  const merchantById = useCallback((id: bigint) => merchants.find((m) => m.id === id), [merchants]);

  /** Nombre legible para una dirección: comercio, cuenta de la demo o 0x1234…abcd. */
  const labelFor = useCallback(
    (who?: Address) => {
      if (!who) return "";
      const you = address && isAddressEqual(who, address) ? " (tú)" : "";
      if (CONTRACT_ADDRESS && isAddressEqual(who, CONTRACT_ADDRESS)) return "Mercado (custodia)";
      const merchant = merchants.find((m) => isAddressEqual(m.wallet, who));
      if (merchant) return merchant.name + you;
      const demo = DEMO_ACCOUNTS.find((a) => isAddressEqual(a.address, who));
      if (demo) return demo.name + you;
      if (owner && isAddressEqual(who, owner)) return "Admin" + you;
      return shortAddress(who) + you;
    },
    [address, merchants, owner],
  );

  return {
    address,
    owner,
    merchants,
    missions,
    rewards,
    listings,
    balances,
    isOwner,
    myMerchant,
    merchantById,
    labelFor,
    isLoading: state.isLoading,
    error: state.error,
  };
}
