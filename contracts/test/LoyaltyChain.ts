import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { network } from "hardhat";
import { parseEther } from "viem";

// Recorre la demo completa tal como la verá el jurado.
describe("LoyaltyChain: demo de punta a punta", async function () {
  const { viem } = await network.create();
  const publicClient = await viem.getPublicClient();
  const [admin, cafe, clienteA, clienteB] = await viem.getWalletClients();

  it("acumular, transferir, vender y canjear", async function () {
    const loyalty = await viem.deployContract("LoyaltyChain");
    const deployBlock = await publicClient.getBlockNumber();

    // 1. El admin registra la cafetería. Su punto se llama CAFE.
    await viem.assertions.emitWithArgs(
      loyalty.write.registerMerchant([cafe.account.address, "Café Beauchef", "CAFE"], {
        account: admin.account,
      }),
      loyalty,
      "MerchantRegistered",
      [1n, cafe.account.address, "Café Beauchef", "CAFE"],
    );
    const cafeId = 1n;

    // 2. La cafetería define una misión y un premio.
    const asCafe = { account: cafe.account };
    await loyalty.write.createMission(["Compra 5 cafés", 50n], asCafe);
    await loyalty.write.createReward(["Café", 100n], asCafe);

    // 3. Cliente A compra $10.000 (100 puntos) y cumple la misión (50 puntos).
    await loyalty.write.rewardPurchase([clienteA.account.address, 10_000n], asCafe);
    await loyalty.write.completeMission([0n, clienteA.account.address], asCafe);
    assert.equal(await loyalty.read.balanceOf([clienteA.account.address, cafeId]), 150n);

    // 4. Cliente A le regala 20 puntos a Cliente B.
    await loyalty.write.transferPoints([clienteB.account.address, cafeId, 20n], {
      account: clienteA.account,
    });

    // 5. Cliente A vende 80 puntos en el mercado y Cliente B los compra.
    const precio = parseEther("0.01");
    await loyalty.write.listForSale([cafeId, 80n, precio], { account: clienteA.account });
    await viem.assertions.balancesHaveChanged(
      loyalty.write.buyListing([0n], { account: clienteB.account, value: precio }),
      [
        { address: clienteA.account.address, amount: precio },
        { address: loyalty.address, amount: 0n },
      ],
    );
    assert.equal(await loyalty.read.balanceOf([clienteB.account.address, cafeId]), 100n);
    assert.equal(await loyalty.read.balanceOf([clienteA.account.address, cafeId]), 50n);

    // 6. Cliente B canjea un café en la cafetería.
    await viem.assertions.emitWithArgs(
      loyalty.write.redeemReward([0n], { account: clienteB.account }),
      loyalty,
      "RewardRedeemed",
      [1n, 0n, cafeId, clienteB.account.address, 100n],
    );
    assert.equal(await loyalty.read.balanceOf([clienteB.account.address, cafeId]), 0n);

    // 7. El historial queda registrado en eventos (lo que muestra la web y Snowtrace).
    const canjes = await publicClient.getContractEvents({
      address: loyalty.address,
      abi: loyalty.abi,
      eventName: "RewardRedeemed",
      fromBlock: deployBlock,
      strict: true,
    });
    assert.equal(canjes.length, 1);

    // Las consultas que usará la web.
    const [comercio] = await loyalty.read.getMerchants();
    assert.equal(comercio.symbol, "CAFE");
    const [venta] = await loyalty.read.getListings();
    assert.equal(venta.active, false);
  });
});
