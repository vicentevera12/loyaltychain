"use client";

import { useState } from "react";
import { parseEventLogs, type Hash } from "viem";
import { loyaltyAbi } from "@/lib/abi";
import { txUrl } from "@/lib/config";
import { formatInt } from "@/lib/format";
import { type Reward, useLoyaltyData } from "../data";
import { useTx } from "../tx";
import { Badge, Button, Card, Empty } from "../ui";

type Voucher = { id: bigint; reward: string; merchant: string; hash: Hash };

export function RewardsTab() {
  const data = useLoyaltyData();
  const { run, busy } = useTx();
  const [voucher, setVoucher] = useState<Voucher | null>(null);

  async function redeem(reward: Reward) {
    const merchant = data.merchantById(reward.merchantId);
    const receipt = await run(`Canjear “${reward.name}” por ${formatInt(reward.cost)} ${merchant?.symbol}`, {
      functionName: "redeemReward",
      args: [reward.id],
    });
    if (!receipt) return;
    const [event] = parseEventLogs({ abi: loyaltyAbi, logs: receipt.logs, eventName: "RewardRedeemed" });
    if (event) {
      setVoucher({
        id: event.args.redemptionId,
        reward: reward.name,
        merchant: merchant?.name ?? "",
        hash: receipt.transactionHash,
      });
    }
  }

  if (data.merchants.length === 0) return <Empty>Todavía no hay comercios en la red.</Empty>;

  return (
    <div className="space-y-5">
      {voucher && (
        <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-5">
          <p className="text-sm font-medium text-emerald-800">Canje confirmado</p>
          <p className="mt-1 text-2xl font-bold">Comprobante #{voucher.id.toString()}</p>
          <p className="mt-1 text-sm">
            {voucher.reward} en {voucher.merchant}. Muestra este número en el local.{" "}
            <a className="text-brand underline" href={txUrl(voucher.hash)} target="_blank" rel="noreferrer">
              Ver en Snowtrace ↗
            </a>
          </p>
        </div>
      )}

      {data.merchants.map((merchant) => {
        const balance = data.balances.get(merchant.id) ?? 0n;
        const rewards = data.rewards.filter((r) => r.merchantId === merchant.id && r.active);
        const missions = data.missions.filter((m) => m.merchantId === merchant.id && m.active);
        return (
          <Card
            key={merchant.id.toString()}
            title={
              <span className="flex items-center gap-2">
                {merchant.name} {!merchant.active && <Badge tone="red">Suspendido</Badge>}
              </span>
            }
            subtitle={`Tienes ${formatInt(balance)} ${merchant.symbol}`}
          >
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <h4 className="mb-2 text-xs font-semibold tracking-wide text-zinc-500 uppercase">Premios</h4>
                {rewards.length === 0 ? (
                  <p className="text-sm text-zinc-500">Este comercio aún no publica premios.</p>
                ) : (
                  <ul className="space-y-2">
                    {rewards.map((reward) => (
                      <li
                        key={reward.id.toString()}
                        className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 p-3"
                      >
                        <div>
                          <p className="font-medium">{reward.name}</p>
                          <p className="text-sm text-zinc-500">
                            {formatInt(reward.cost)} {merchant.symbol}
                          </p>
                        </div>
                        <Button disabled={busy || balance < reward.cost} onClick={() => redeem(reward)}>
                          {balance < reward.cost ? `Faltan ${formatInt(reward.cost - balance)}` : "Canjear"}
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <h4 className="mb-2 text-xs font-semibold tracking-wide text-zinc-500 uppercase">Cómo ganar puntos</h4>
                <ul className="space-y-2 text-sm">
                  <li className="rounded-xl bg-zinc-50 p-3">
                    🛒 Compras: <b>{formatInt(merchant.pointsPer1000Clp)}</b> {merchant.symbol} por cada $1.000
                  </li>
                  {missions.map((mission) => (
                    <li key={mission.id.toString()} className="rounded-xl bg-zinc-50 p-3">
                      🎯 {mission.name}: <b>{formatInt(mission.points)}</b> {merchant.symbol}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
