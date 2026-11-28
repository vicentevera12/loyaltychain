// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IERC1155Errors} from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";
import {LoyaltyChain} from "./LoyaltyChain.sol";

/// Pruebas de las reglas de negocio de LoyaltyChain.
/// Esta prueba despliega el contrato, así que actúa como administrador.
contract LoyaltyChainTest is Test {
    LoyaltyChain loyalty;

    address cafe = makeAddr("cafe");
    address libreria = makeAddr("libreria");
    address clienteA = makeAddr("clienteA");
    address clienteB = makeAddr("clienteB");
    address extrano = makeAddr("extrano");

    uint256 cafeId;
    uint256 libreriaId;

    function setUp() public {
        loyalty = new LoyaltyChain();
        cafeId = loyalty.registerMerchant(cafe, unicode"Café Beauchef", "CAFE");
        libreriaId = loyalty.registerMerchant(libreria, unicode"Librería Central", "LIBRO");
    }

    // Ayuda: la cafetería entrega puntos al cliente por una compra.
    function _compra(address cliente, uint256 montoClp) internal {
        vm.prank(cafe);
        loyalty.rewardPurchase(cliente, montoClp);
    }

    // ------------------------------------------------------------------
    // Administrador y comercios
    // ------------------------------------------------------------------

    function test_RegistraComercios() public view {
        assertEq(cafeId, 1);
        assertEq(libreriaId, 2);
        assertEq(loyalty.merchantCount(), 2);
        assertEq(loyalty.merchantIdOf(cafe), cafeId);
        assertEq(loyalty.getMerchant(cafeId).symbol, "CAFE");
        assertEq(loyalty.getMerchant(cafeId).pointsPer1000Clp, 10);
    }

    function test_SoloElAdminRegistraComercios() public {
        vm.prank(extrano);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, extrano));
        loyalty.registerMerchant(extrano, "Falso", "FAKE");
    }

    function test_NoSeRegistraDosVecesLaMismaCuenta() public {
        vm.expectRevert(abi.encodeWithSelector(LoyaltyChain.AlreadyAMerchant.selector, cafe));
        loyalty.registerMerchant(cafe, "Otra", "OTRA");
    }

    // ------------------------------------------------------------------
    // Ganar puntos
    // ------------------------------------------------------------------

    function test_CompraDe10000Da100Puntos() public {
        _compra(clienteA, 10_000);
        assertEq(loyalty.balanceOf(clienteA, cafeId), 100);
        // Los puntos son de la cafetería, no de la librería.
        assertEq(loyalty.balanceOf(clienteA, libreriaId), 0);
    }

    function testFuzz_ReglaDeCompra(uint64 montoClp) public {
        vm.assume(montoClp >= 100);
        _compra(clienteA, montoClp);
        assertEq(loyalty.balanceOf(clienteA, cafeId), (uint256(montoClp) * 10) / 1000);
    }

    function test_ComercioCambiaSuReglaSoloParaElFuturo() public {
        _compra(clienteA, 10_000); // 100 puntos con la regla inicial
        vm.prank(cafe);
        loyalty.setPurchaseRate(20); // ahora 20 puntos por cada $1.000
        _compra(clienteA, 10_000); // 200 puntos más
        assertEq(loyalty.balanceOf(clienteA, cafeId), 300);
    }

    function test_SoloComerciosEntreganPuntos() public {
        vm.prank(extrano);
        vm.expectRevert(abi.encodeWithSelector(LoyaltyChain.NotAMerchant.selector, extrano));
        loyalty.rewardPurchase(clienteA, 10_000);

        // Ni siquiera el administrador puede inventar puntos.
        vm.expectRevert(abi.encodeWithSelector(LoyaltyChain.NotAMerchant.selector, address(this)));
        loyalty.rewardPurchase(clienteA, 10_000);
    }

    function test_ComercioNoSeDaPuntosASiMismo() public {
        vm.prank(cafe);
        vm.expectRevert(LoyaltyChain.CannotRewardYourself.selector);
        loyalty.rewardPurchase(cafe, 10_000);
    }

    function test_CompraMuyChicaSeRechaza() public {
        vm.prank(cafe);
        vm.expectRevert(LoyaltyChain.InvalidAmount.selector);
        loyalty.rewardPurchase(clienteA, 50); // daría 0 puntos
    }

    function test_MisionEntregaPuntos() public {
        vm.startPrank(cafe);
        uint256 misionId = loyalty.createMission(unicode"Compra 5 cafés", 50);
        loyalty.completeMission(misionId, clienteA);
        vm.stopPrank();
        assertEq(loyalty.balanceOf(clienteA, cafeId), 50);
    }

    function test_OtroComercioNoUsaMisionAjena() public {
        vm.prank(cafe);
        uint256 misionId = loyalty.createMission(unicode"Compra 5 cafés", 50);

        vm.prank(libreria);
        vm.expectRevert(LoyaltyChain.NotYourItem.selector);
        loyalty.completeMission(misionId, clienteA);
    }

    function test_MisionDesactivadaNoEntregaPuntos() public {
        vm.startPrank(cafe);
        uint256 misionId = loyalty.createMission(unicode"Compra 5 cafés", 50);
        loyalty.setMissionActive(misionId, false);
        vm.expectRevert(abi.encodeWithSelector(LoyaltyChain.MissionInactive.selector, misionId));
        loyalty.completeMission(misionId, clienteA);
        vm.stopPrank();
    }

    // ------------------------------------------------------------------
    // Garantía central: los puntos son del cliente
    // ------------------------------------------------------------------

    function test_AdminSuspendidoNoBorraPuntos() public {
        _compra(clienteA, 10_000);
        loyalty.setMerchantActive(cafeId, false);

        // El comercio suspendido ya no puede entregar puntos nuevos...
        vm.prank(cafe);
        vm.expectRevert(abi.encodeWithSelector(LoyaltyChain.MerchantInactive.selector, cafeId));
        loyalty.rewardPurchase(clienteA, 10_000);

        // ...pero los puntos que el cliente ya tenía siguen siendo suyos.
        assertEq(loyalty.balanceOf(clienteA, cafeId), 100);
    }

    function test_NadieMueveMisPuntosSinPermiso() public {
        _compra(clienteA, 10_000);

        // Ni el administrador...
        vm.expectRevert(
            abi.encodeWithSelector(IERC1155Errors.ERC1155MissingApprovalForAll.selector, address(this), clienteA)
        );
        loyalty.safeTransferFrom(clienteA, address(this), cafeId, 100, "");

        // ...ni el comercio que los emitió.
        vm.prank(cafe);
        vm.expectRevert(abi.encodeWithSelector(IERC1155Errors.ERC1155MissingApprovalForAll.selector, cafe, clienteA));
        loyalty.safeTransferFrom(clienteA, cafe, cafeId, 100, "");

        assertEq(loyalty.balanceOf(clienteA, cafeId), 100);
    }

    function test_LosPuntosNoVencen() public {
        _compra(clienteA, 10_000);
        vm.warp(block.timestamp + 10 * 365 days); // 10 años después
        assertEq(loyalty.balanceOf(clienteA, cafeId), 100);
    }

    function test_ClienteTransfierePuntos() public {
        _compra(clienteA, 10_000);
        vm.prank(clienteA);
        loyalty.transferPoints(clienteB, cafeId, 40);
        assertEq(loyalty.balanceOf(clienteA, cafeId), 60);
        assertEq(loyalty.balanceOf(clienteB, cafeId), 40);
    }

    function test_NoSeTransfiereMasDeLoQueSeTiene() public {
        _compra(clienteA, 10_000);
        vm.prank(clienteA);
        vm.expectRevert(
            abi.encodeWithSelector(IERC1155Errors.ERC1155InsufficientBalance.selector, clienteA, 100, 101, cafeId)
        );
        loyalty.transferPoints(clienteB, cafeId, 101);
    }

    // ------------------------------------------------------------------
    // Canje de premios
    // ------------------------------------------------------------------

    function _crearPremioCafe() internal returns (uint256 premioId) {
        vm.prank(cafe);
        premioId = loyalty.createReward(unicode"Café", 100);
    }

    function test_CanjeGastaPuntos() public {
        uint256 premioId = _crearPremioCafe();
        _compra(clienteA, 15_000); // 150 puntos

        vm.prank(clienteA);
        uint256 comprobante = loyalty.redeemReward(premioId);

        assertEq(comprobante, 1);
        assertEq(loyalty.balanceOf(clienteA, cafeId), 50);
    }

    function test_NoSeCanjeaSinPuntosSuficientes() public {
        uint256 premioId = _crearPremioCafe();
        _compra(clienteA, 5_000); // 50 puntos

        vm.prank(clienteA);
        vm.expectRevert(
            abi.encodeWithSelector(IERC1155Errors.ERC1155InsufficientBalance.selector, clienteA, 50, 100, cafeId)
        );
        loyalty.redeemReward(premioId);
    }

    function test_PuntosDeOtroComercioNoSirven() public {
        uint256 premioId = _crearPremioCafe();
        // El cliente tiene puntos de la librería, pero el café se paga con puntos CAFE.
        vm.prank(libreria);
        loyalty.rewardPurchase(clienteA, 50_000);

        vm.prank(clienteA);
        vm.expectRevert(
            abi.encodeWithSelector(IERC1155Errors.ERC1155InsufficientBalance.selector, clienteA, 0, 100, cafeId)
        );
        loyalty.redeemReward(premioId);
    }

    function test_PremioDesactivadoNoSeCanjea() public {
        uint256 premioId = _crearPremioCafe();
        _compra(clienteA, 10_000);
        vm.prank(cafe);
        loyalty.setRewardActive(premioId, false);

        vm.prank(clienteA);
        vm.expectRevert(abi.encodeWithSelector(LoyaltyChain.RewardInactive.selector, premioId));
        loyalty.redeemReward(premioId);
    }

    function test_SePuedeCanjearAunqueElComercioEsteSuspendido() public {
        uint256 premioId = _crearPremioCafe();
        _compra(clienteA, 10_000);
        loyalty.setMerchantActive(cafeId, false);

        vm.prank(clienteA);
        loyalty.redeemReward(premioId);
        assertEq(loyalty.balanceOf(clienteA, cafeId), 0);
    }

    // ------------------------------------------------------------------
    // Mercado entre usuarios
    // ------------------------------------------------------------------

    uint256 constant PRECIO = 0.01 ether; // 0,01 AVAX

    function _publicarVenta() internal returns (uint256 ventaId) {
        _compra(clienteA, 10_000); // 100 puntos
        vm.prank(clienteA);
        ventaId = loyalty.listForSale(cafeId, 60, PRECIO);
    }

    function test_PublicarVentaDejaPuntosEnCustodia() public {
        _publicarVenta();
        assertEq(loyalty.balanceOf(clienteA, cafeId), 40);
        assertEq(loyalty.balanceOf(address(loyalty), cafeId), 60);
    }

    function test_CompraIntercambiaPuntosYPago() public {
        uint256 ventaId = _publicarVenta();
        vm.deal(clienteB, 1 ether);

        vm.prank(clienteB);
        loyalty.buyListing{value: PRECIO}(ventaId);

        assertEq(loyalty.balanceOf(clienteB, cafeId), 60);
        assertEq(loyalty.balanceOf(address(loyalty), cafeId), 0);
        assertEq(clienteA.balance, PRECIO); // el vendedor recibió el pago
        assertEq(address(loyalty).balance, 0); // el contrato no se queda con nada
    }

    function test_PrecioIncorrectoSeRechaza() public {
        uint256 ventaId = _publicarVenta();
        vm.deal(clienteB, 1 ether);

        vm.prank(clienteB);
        vm.expectRevert(abi.encodeWithSelector(LoyaltyChain.WrongPrice.selector, PRECIO, PRECIO - 1));
        loyalty.buyListing{value: PRECIO - 1}(ventaId);
    }

    function test_NoSeCompraDosVeces() public {
        uint256 ventaId = _publicarVenta();
        vm.deal(clienteB, 1 ether);
        vm.deal(extrano, 1 ether);

        vm.prank(clienteB);
        loyalty.buyListing{value: PRECIO}(ventaId);

        vm.prank(extrano);
        vm.expectRevert(abi.encodeWithSelector(LoyaltyChain.ListingNotActive.selector, ventaId));
        loyalty.buyListing{value: PRECIO}(ventaId);
    }

    function test_NoSeCompraLaPropiaVenta() public {
        uint256 ventaId = _publicarVenta();
        vm.deal(clienteA, 1 ether);

        vm.prank(clienteA);
        vm.expectRevert(LoyaltyChain.CannotBuyOwnListing.selector);
        loyalty.buyListing{value: PRECIO}(ventaId);
    }

    function test_VendedorCancelaYRecuperaPuntos() public {
        uint256 ventaId = _publicarVenta();
        vm.prank(clienteA);
        loyalty.cancelListing(ventaId);
        assertEq(loyalty.balanceOf(clienteA, cafeId), 100);
    }

    function test_SoloElVendedorCancela() public {
        uint256 ventaId = _publicarVenta();
        vm.prank(extrano);
        vm.expectRevert(LoyaltyChain.NotYourItem.selector);
        loyalty.cancelListing(ventaId);
    }

    function test_NoSeVendeMasDeLoQueSeTiene() public {
        _compra(clienteA, 10_000); // 100 puntos
        vm.prank(clienteA);
        vm.expectRevert(
            abi.encodeWithSelector(IERC1155Errors.ERC1155InsufficientBalance.selector, clienteA, 100, 500, cafeId)
        );
        loyalty.listForSale(cafeId, 500, PRECIO);
    }
}
