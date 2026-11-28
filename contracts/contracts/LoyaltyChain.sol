// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC1155} from "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title LoyaltyChain
/// @notice Puntos de fidelización que son del cliente.
///
/// - Cada comercio emite su propio punto (un "token id" del estándar ERC-1155).
/// - Cada comercio define sus misiones, su regla por compras y sus premios.
/// - Una vez entregados, los puntos son del cliente: no vencen, y nadie
///   (ni el comercio ni el administrador) puede quitárselos.
/// - El cliente puede transferirlos, venderlos en el mercado del contrato
///   o canjearlos por premios en el comercio que los emitió.
contract LoyaltyChain is ERC1155, Ownable, ReentrancyGuard {
    // ------------------------------------------------------------------
    // Datos
    // ------------------------------------------------------------------

    string public constant name = "LoyaltyChain";
    string public constant symbol = "LOYAL";

    /// @notice Regla inicial por compras: 10 puntos por cada $1.000 CLP
    ///         (1 punto por cada $100). Cada comercio puede cambiarla.
    uint256 public constant DEFAULT_POINTS_PER_1000_CLP = 10;

    struct Merchant {
        address wallet; // cuenta del comercio
        string name; // ej: "Café Beauchef"
        string symbol; // nombre de su punto, ej: "CAFE"
        uint256 pointsPer1000Clp; // puntos por cada $1.000 CLP comprados
        bool active; // si puede entregar puntos nuevos
    }

    struct Mission {
        uint256 merchantId;
        string name; // ej: "Compra 5 cafés"
        uint256 points; // puntos que entrega
        bool active;
    }

    struct Reward {
        uint256 merchantId;
        string name; // ej: "Café"
        uint256 cost; // ej: 100 puntos del comercio
        bool active;
    }

    struct Listing {
        address seller;
        uint256 merchantId; // qué punto se vende
        uint256 amount; // cuántos puntos
        uint256 price; // precio total en AVAX (en wei)
        bool active;
    }

    /// @dev El id de cada comercio es su posición + 1 (el id 0 significa "no es comercio").
    Merchant[] private _merchants;
    Mission[] private _missions;
    Reward[] private _rewards;
    Listing[] private _listings;

    /// @notice Id de comercio de cada cuenta (0 = no es comercio).
    mapping(address => uint256) public merchantIdOf;

    /// @notice Cantidad de canjes realizados (sirve como número de comprobante).
    uint256 public redemptionCount;

    // ------------------------------------------------------------------
    // Eventos: el historial público de todo lo que pasa
    // ------------------------------------------------------------------

    event MerchantRegistered(uint256 indexed merchantId, address indexed wallet, string name, string symbol);
    event MerchantStatusChanged(uint256 indexed merchantId, bool active);
    event PurchaseRateChanged(uint256 indexed merchantId, uint256 pointsPer1000Clp);
    event PurchaseRewarded(uint256 indexed merchantId, address indexed customer, uint256 amountClp, uint256 points);
    event MissionCreated(uint256 indexed missionId, uint256 indexed merchantId, string name, uint256 points);
    event MissionStatusChanged(uint256 indexed missionId, bool active);
    event MissionCompleted(uint256 indexed missionId, uint256 indexed merchantId, address indexed customer, uint256 points);
    event RewardCreated(uint256 indexed rewardId, uint256 indexed merchantId, string name, uint256 cost);
    event RewardStatusChanged(uint256 indexed rewardId, bool active);
    event RewardRedeemed(
        uint256 indexed redemptionId, uint256 indexed rewardId, uint256 indexed merchantId, address customer, uint256 cost
    );
    event Listed(uint256 indexed listingId, address indexed seller, uint256 indexed merchantId, uint256 amount, uint256 price);
    event ListingCancelled(uint256 indexed listingId);
    event ListingSold(uint256 indexed listingId, address indexed buyer, address indexed seller, uint256 price);

    // ------------------------------------------------------------------
    // Errores: por qué se rechaza una operación
    // ------------------------------------------------------------------

    error NotAMerchant(address account);
    error AlreadyAMerchant(address account);
    error InvalidAddress();
    error InvalidAmount();
    error EmptyText();
    error UnknownMerchant(uint256 merchantId);
    error MerchantInactive(uint256 merchantId);
    error UnknownMission(uint256 missionId);
    error MissionInactive(uint256 missionId);
    error UnknownReward(uint256 rewardId);
    error RewardInactive(uint256 rewardId);
    error NotYourItem();
    error CannotRewardYourself();
    error UnknownListing(uint256 listingId);
    error ListingNotActive(uint256 listingId);
    error WrongPrice(uint256 expected, uint256 sent);
    error CannotBuyOwnListing();
    error PaymentFailed();

    /// @notice Quien despliega el contrato queda como administrador de la plataforma.
    constructor() ERC1155("") Ownable(msg.sender) {}

    // ------------------------------------------------------------------
    // Administrador: decide qué comercios entran a la red
    // ------------------------------------------------------------------

    /// @notice Suma un comercio a la red y crea su propio punto.
    function registerMerchant(address wallet, string calldata merchantName, string calldata merchantSymbol)
        external
        onlyOwner
        returns (uint256 merchantId)
    {
        if (wallet == address(0)) revert InvalidAddress();
        if (merchantIdOf[wallet] != 0) revert AlreadyAMerchant(wallet);
        if (bytes(merchantName).length == 0 || bytes(merchantSymbol).length == 0) revert EmptyText();

        _merchants.push(Merchant(wallet, merchantName, merchantSymbol, DEFAULT_POINTS_PER_1000_CLP, true));
        merchantId = _merchants.length;
        merchantIdOf[wallet] = merchantId;

        emit MerchantRegistered(merchantId, wallet, merchantName, merchantSymbol);
    }

    /// @notice Suspende o reactiva la emisión de puntos nuevos de un comercio.
    ///         No toca los puntos que los clientes ya tienen: esos siguen siendo suyos.
    function setMerchantActive(uint256 merchantId, bool active) external onlyOwner {
        _merchantStorage(merchantId).active = active;
        emit MerchantStatusChanged(merchantId, active);
    }

    // ------------------------------------------------------------------
    // Comercio: define sus reglas y entrega SUS puntos
    // ------------------------------------------------------------------

    /// @notice Cambia cuántos puntos da el comercio por cada $1.000 CLP de compra.
    ///         Solo afecta compras futuras, nunca los puntos ya entregados.
    function setPurchaseRate(uint256 pointsPer1000Clp) external {
        uint256 merchantId = _callerMerchantId();
        if (pointsPer1000Clp == 0) revert InvalidAmount();
        _merchants[merchantId - 1].pointsPer1000Clp = pointsPer1000Clp;
        emit PurchaseRateChanged(merchantId, pointsPer1000Clp);
    }

    /// @notice Registra una compra y entrega puntos según la regla del comercio.
    function rewardPurchase(address customer, uint256 amountClp) external returns (uint256 points) {
        uint256 merchantId = _activeCallerMerchantId();
        _checkCustomer(customer);

        points = (amountClp * _merchants[merchantId - 1].pointsPer1000Clp) / 1000;
        if (points == 0) revert InvalidAmount();

        _mint(customer, merchantId, points, "");
        emit PurchaseRewarded(merchantId, customer, amountClp, points);
    }

    /// @notice Crea una misión del comercio (ej: "Compra 5 cafés" = 50 puntos).
    function createMission(string calldata missionName, uint256 points) external returns (uint256 missionId) {
        uint256 merchantId = _callerMerchantId();
        if (bytes(missionName).length == 0) revert EmptyText();
        if (points == 0) revert InvalidAmount();

        missionId = _missions.length;
        _missions.push(Mission(merchantId, missionName, points, true));
        emit MissionCreated(missionId, merchantId, missionName, points);
    }

    /// @notice Activa o desactiva una misión propia.
    function setMissionActive(uint256 missionId, bool active) external {
        Mission storage mission = _missionStorage(missionId);
        if (mission.merchantId != _callerMerchantId()) revert NotYourItem();
        mission.active = active;
        emit MissionStatusChanged(missionId, active);
    }

    /// @notice Marca una misión como cumplida por un cliente y le entrega los puntos.
    function completeMission(uint256 missionId, address customer) external {
        uint256 merchantId = _activeCallerMerchantId();
        Mission storage mission = _missionStorage(missionId);
        if (mission.merchantId != merchantId) revert NotYourItem();
        if (!mission.active) revert MissionInactive(missionId);
        _checkCustomer(customer);

        _mint(customer, merchantId, mission.points, "");
        emit MissionCompleted(missionId, merchantId, customer, mission.points);
    }

    /// @notice Publica un premio del comercio (ej: "Café" = 100 puntos).
    function createReward(string calldata rewardName, uint256 cost) external returns (uint256 rewardId) {
        uint256 merchantId = _callerMerchantId();
        if (bytes(rewardName).length == 0) revert EmptyText();
        if (cost == 0) revert InvalidAmount();

        rewardId = _rewards.length;
        _rewards.push(Reward(merchantId, rewardName, cost, true));
        emit RewardCreated(rewardId, merchantId, rewardName, cost);
    }

    /// @notice Activa o desactiva un premio propio.
    function setRewardActive(uint256 rewardId, bool active) external {
        Reward storage reward = _rewardStorage(rewardId);
        if (reward.merchantId != _callerMerchantId()) revert NotYourItem();
        reward.active = active;
        emit RewardStatusChanged(rewardId, active);
    }

    // ------------------------------------------------------------------
    // Cliente: usa SUS puntos como quiera
    // ------------------------------------------------------------------

    /// @notice Canjea un premio. Gasta los puntos del comercio que lo ofrece.
    /// @return redemptionId Número de comprobante para mostrar en el local.
    function redeemReward(uint256 rewardId) external nonReentrant returns (uint256 redemptionId) {
        Reward storage reward = _rewardStorage(rewardId);
        if (!reward.active) revert RewardInactive(rewardId);

        // Si no alcanzan los puntos, la operación se rechaza completa.
        _burn(msg.sender, reward.merchantId, reward.cost);

        redemptionId = ++redemptionCount;
        emit RewardRedeemed(redemptionId, rewardId, reward.merchantId, msg.sender, reward.cost);
    }

    /// @notice Regala o transfiere puntos propios a otra persona.
    function transferPoints(address to, uint256 merchantId, uint256 amount) external nonReentrant {
        _merchantStorage(merchantId);
        if (amount == 0) revert InvalidAmount();
        _safeTransferFrom(msg.sender, to, merchantId, amount, "");
    }

    // ------------------------------------------------------------------
    // Mercado: compra y venta de puntos entre usuarios, pagando en AVAX
    // ------------------------------------------------------------------

    /// @notice Pone puntos a la venta. El contrato los guarda en custodia hasta
    ///         que alguien los compre o el vendedor cancele.
    /// @param price Precio total en wei (1 AVAX = 10^18 wei).
    function listForSale(uint256 merchantId, uint256 amount, uint256 price)
        external
        nonReentrant
        returns (uint256 listingId)
    {
        _merchantStorage(merchantId);
        if (amount == 0 || price == 0) revert InvalidAmount();

        // Mueve los puntos del vendedor a la custodia del contrato.
        _update(msg.sender, address(this), _single(merchantId), _single(amount));

        listingId = _listings.length;
        _listings.push(Listing(msg.sender, merchantId, amount, price, true));
        emit Listed(listingId, msg.sender, merchantId, amount, price);
    }

    /// @notice El vendedor retira su oferta y recupera sus puntos.
    function cancelListing(uint256 listingId) external nonReentrant {
        Listing storage listing = _activeListing(listingId);
        if (listing.seller != msg.sender) revert NotYourItem();

        listing.active = false;
        _safeTransferFrom(address(this), msg.sender, listing.merchantId, listing.amount, "");
        emit ListingCancelled(listingId);
    }

    /// @notice Compra una oferta completa. Los puntos y el pago se intercambian
    ///         en la misma operación: o pasan ambos, o no pasa nada.
    function buyListing(uint256 listingId) external payable nonReentrant {
        Listing storage listing = _activeListing(listingId);
        if (listing.seller == msg.sender) revert CannotBuyOwnListing();
        if (msg.value != listing.price) revert WrongPrice(listing.price, msg.value);

        listing.active = false;
        _safeTransferFrom(address(this), msg.sender, listing.merchantId, listing.amount, "");

        (bool paid,) = listing.seller.call{value: msg.value}("");
        if (!paid) revert PaymentFailed();

        emit ListingSold(listingId, msg.sender, listing.seller, msg.value);
    }

    // ------------------------------------------------------------------
    // Consultas (gratis, no cambian nada)
    // ------------------------------------------------------------------

    function merchantCount() external view returns (uint256) {
        return _merchants.length;
    }

    function getMerchant(uint256 merchantId) external view returns (Merchant memory) {
        return _merchantStorage(merchantId);
    }

    function getMerchants() external view returns (Merchant[] memory) {
        return _merchants;
    }

    function getMissions() external view returns (Mission[] memory) {
        return _missions;
    }

    function getRewards() external view returns (Reward[] memory) {
        return _rewards;
    }

    function getListings() external view returns (Listing[] memory) {
        return _listings;
    }

    // ------------------------------------------------------------------
    // Funciones internas de apoyo
    // ------------------------------------------------------------------

    function _callerMerchantId() internal view returns (uint256 merchantId) {
        merchantId = merchantIdOf[msg.sender];
        if (merchantId == 0) revert NotAMerchant(msg.sender);
    }

    function _activeCallerMerchantId() internal view returns (uint256 merchantId) {
        merchantId = _callerMerchantId();
        if (!_merchants[merchantId - 1].active) revert MerchantInactive(merchantId);
    }

    function _checkCustomer(address customer) internal view {
        if (customer == address(0)) revert InvalidAddress();
        if (customer == msg.sender) revert CannotRewardYourself();
    }

    function _merchantStorage(uint256 merchantId) internal view returns (Merchant storage) {
        if (merchantId == 0 || merchantId > _merchants.length) revert UnknownMerchant(merchantId);
        return _merchants[merchantId - 1];
    }

    function _missionStorage(uint256 missionId) internal view returns (Mission storage) {
        if (missionId >= _missions.length) revert UnknownMission(missionId);
        return _missions[missionId];
    }

    function _rewardStorage(uint256 rewardId) internal view returns (Reward storage) {
        if (rewardId >= _rewards.length) revert UnknownReward(rewardId);
        return _rewards[rewardId];
    }

    function _activeListing(uint256 listingId) internal view returns (Listing storage listing) {
        if (listingId >= _listings.length) revert UnknownListing(listingId);
        listing = _listings[listingId];
        if (!listing.active) revert ListingNotActive(listingId);
    }

    function _single(uint256 value) private pure returns (uint256[] memory array) {
        array = new uint256[](1);
        array[0] = value;
    }
}
