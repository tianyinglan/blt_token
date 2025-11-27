// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/token/ERC721/ERC721Upgradeable.sol";
import "@openzeppelin/contracts-upgradeable/token/ERC721/extensions/ERC721URIStorageUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/token/ERC721/extensions/ERC721EnumerableUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/AccessControlUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/utils/ReentrancyGuardUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/utils/PausableUpgradeable.sol";

/**
 * @title EquipmentNFT - 优化版设备NFT合约
 * @notice 代表真实世界设备资产的NFT，支持投资、租赁、维修记录等功能
 */
contract EquipmentNFT is
    Initializable,
    UUPSUpgradeable,
    ERC721Upgradeable,
    ERC721URIStorageUpgradeable,
    ERC721EnumerableUpgradeable,
    AccessControlUpgradeable,
    ReentrancyGuardUpgradeable,
    PausableUpgradeable
{
    // ==================== 角色定义 ====================
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    bytes32 public constant OPERATOR_ROLE = keccak256("OPERATOR_ROLE");
    bytes32 public constant APPRAISER_ROLE = keccak256("APPRAISER_ROLE");

    // ==================== 枚举类型 ====================
    enum EquipmentStatus {
        PENDING, // 待筹资
        FUNDED, // 已筹资
        PURCHASED, // 已购买
        RENTED, // 已租出
        MAINTENANCE, // 维修中
        RETIRED // 已退役
    }

    // ==================== 结构体定义 ====================
    struct Equipment {
        uint256 tokenId;
        string name;
        string category;
        string model;
        string manufacturer;
        uint256 purchasePrice;
        uint256 currentValue;
        uint256 totalInvestment;
        uint256 totalRentalIncome;
        uint256 totalMaintenanceCost;
        EquipmentStatus status;
        uint256 createdAt;
        uint256 updatedAt;
        address currentOwner;
        address originalInvestor;
        string metadataURI;
        bool isActive;
    }

    struct MaintenanceRecord {
        uint256 timestamp;
        string description;
        uint256 cost;
        string serviceProvider;
        bool isCompleted;
    }

    struct RentalInfo {
        address renter;
        uint256 startTime;
        uint256 endTime;
        uint256 dailyRate;
        bool isActive;
    }

    // ==================== 状态变量 ====================
    mapping(uint256 => Equipment) public equipments;
    mapping(uint256 => MaintenanceRecord[]) public maintenanceRecords;
    mapping(uint256 => RentalInfo) public rentalInfo;
    mapping(address => uint256[]) public userEquipments;
    mapping(string => uint256[]) public categoryEquipments;

    uint256 public totalEquipments;
    uint256 public totalInvestment;
    uint256 public totalRentalIncome;
    uint256 public totalMaintenanceCost;

    // 分页查询相关
    uint256 public constant MAX_PAGE_SIZE = 100;

    // 事件定义
    event EquipmentCreated(
        uint256 indexed tokenId,
        string name,
        string category,
        uint256 purchasePrice,
        address indexed creator
    );

    event EquipmentStatusUpdated(
        uint256 indexed tokenId,
        EquipmentStatus oldStatus,
        EquipmentStatus newStatus
    );

    event EquipmentValueUpdated(
        uint256 indexed tokenId,
        uint256 oldValue,
        uint256 newValue,
        address indexed appraiser
    );

    event InvestmentAdded(
        uint256 indexed tokenId,
        uint256 amount,
        address indexed investor
    );

    event RentalStarted(
        uint256 indexed tokenId,
        address indexed renter,
        uint256 dailyRate,
        uint256 duration
    );

    event RentalEnded(
        uint256 indexed tokenId,
        address indexed renter,
        uint256 totalIncome
    );

    event MaintenanceRecorded(
        uint256 indexed tokenId,
        string description,
        uint256 cost,
        string serviceProvider
    );

    event EquipmentTransferred(
        uint256 indexed tokenId,
        address indexed from,
        address indexed to
    );

    // ==================== 初始化函数 ====================
    function initialize(
        string memory name,
        string memory symbol,
        address admin
    ) public initializer {
        __ERC721_init(name, symbol);
        __ERC721URIStorage_init();
        __ERC721Enumerable_init();
        __AccessControl_init();
        __ReentrancyGuard_init();
        __Pausable_init();
        __UUPSUpgradeable_init();

        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(MINTER_ROLE, admin);
        _grantRole(OPERATOR_ROLE, admin);
        _grantRole(APPRAISER_ROLE, admin);
    }

    // ==================== 核心功能函数 ====================

    /**
     * @dev 创建设备NFT
     */
    function createEquipment(
        address to,
        string memory name,
        string memory category,
        string memory model,
        string memory manufacturer,
        uint256 purchasePrice,
        string memory metadataURI
    ) public onlyRole(MINTER_ROLE) whenNotPaused returns (uint256) {
        uint256 tokenId = totalEquipments + 1;
        totalEquipments = tokenId;

        Equipment storage equipment = equipments[tokenId];
        equipment.tokenId = tokenId;
        equipment.name = name;
        equipment.category = category;
        equipment.model = model;
        equipment.manufacturer = manufacturer;
        equipment.purchasePrice = purchasePrice;
        equipment.currentValue = purchasePrice;
        equipment.status = EquipmentStatus.PENDING;
        equipment.createdAt = block.timestamp;
        equipment.updatedAt = block.timestamp;
        equipment.currentOwner = to;
        equipment.originalInvestor = to;
        equipment.metadataURI = metadataURI;
        equipment.isActive = true;

        _mint(to, tokenId);
        _setTokenURI(tokenId, metadataURI);

        userEquipments[to].push(tokenId);
        categoryEquipments[category].push(tokenId);

        emit EquipmentCreated(tokenId, name, category, purchasePrice, to);

        return tokenId;
    }

    /**
     * @dev 批量创建设备NFT
     */
    function batchCreateEquipment(
        address[] calldata recipients,
        string[] calldata names,
        string[] calldata categories,
        string[] calldata models,
        string[] calldata manufacturers,
        uint256[] calldata purchasePrices,
        string[] calldata metadataURIs
    ) external onlyRole(MINTER_ROLE) whenNotPaused {
        require(
            recipients.length == names.length &&
                names.length == categories.length &&
                categories.length == models.length &&
                models.length == manufacturers.length &&
                manufacturers.length == purchasePrices.length &&
                purchasePrices.length == metadataURIs.length,
            "Arrays length mismatch"
        );

        for (uint256 i = 0; i < recipients.length; i++) {
            createEquipment(
                recipients[i],
                names[i],
                categories[i],
                models[i],
                manufacturers[i],
                purchasePrices[i],
                metadataURIs[i]
            );
        }
    }

    /**
     * @dev 更新设备状态
     */
    function updateEquipmentStatus(
        uint256 tokenId,
        EquipmentStatus newStatus
    ) external onlyRole(OPERATOR_ROLE) whenNotPaused {
        require(_ownerOf(tokenId) != address(0), "Equipment does not exist");

        Equipment storage equipment = equipments[tokenId];
        EquipmentStatus oldStatus = equipment.status;
        equipment.status = newStatus;
        equipment.updatedAt = block.timestamp;

        emit EquipmentStatusUpdated(tokenId, oldStatus, newStatus);
    }

    /**
     * @dev 更新设备价值（仅评估师）
     */
    function updateEquipmentValue(
        uint256 tokenId,
        uint256 newValue
    ) external onlyRole(APPRAISER_ROLE) whenNotPaused {
        require(_ownerOf(tokenId) != address(0), "Equipment does not exist");

        Equipment storage equipment = equipments[tokenId];
        uint256 oldValue = equipment.currentValue;
        equipment.currentValue = newValue;
        equipment.updatedAt = block.timestamp;

        emit EquipmentValueUpdated(tokenId, oldValue, newValue, msg.sender);
    }

    /**
     * @dev 添加投资
     */
    function addInvestment(
        uint256 tokenId,
        uint256 amount
    ) external payable whenNotPaused nonReentrant {
        require(_ownerOf(tokenId) != address(0), "Equipment does not exist");
        require(msg.value == amount, "Payment amount mismatch");

        Equipment storage equipment = equipments[tokenId];
        equipment.totalInvestment += amount;
        totalInvestment += amount;

        emit InvestmentAdded(tokenId, amount, msg.sender);
    }

    /**
     * @dev 开始租赁
     */
    function startRental(
        uint256 tokenId,
        address renter,
        uint256 dailyRate,
        uint256 duration
    ) external onlyRole(OPERATOR_ROLE) whenNotPaused {
        require(_ownerOf(tokenId) != address(0), "Equipment does not exist");
        require(
            equipments[tokenId].status == EquipmentStatus.FUNDED,
            "Equipment not available for rental"
        );

        rentalInfo[tokenId] = RentalInfo({
            renter: renter,
            startTime: block.timestamp,
            endTime: block.timestamp + duration,
            dailyRate: dailyRate,
            isActive: true
        });

        equipments[tokenId].status = EquipmentStatus.RENTED;
        equipments[tokenId].updatedAt = block.timestamp;

        emit RentalStarted(tokenId, renter, dailyRate, duration);
    }

    /**
     * @dev 结束租赁
     */
    function endRental(
        uint256 tokenId
    ) external onlyRole(OPERATOR_ROLE) whenNotPaused {
        require(_ownerOf(tokenId) != address(0), "Equipment does not exist");

        RentalInfo storage rental = rentalInfo[tokenId];
        require(rental.isActive, "No active rental");

        uint256 duration = block.timestamp - rental.startTime;
        uint256 totalIncome = (duration / 1 days) * rental.dailyRate;

        equipments[tokenId].totalRentalIncome += totalIncome;
        totalRentalIncome += totalIncome;

        rental.isActive = false;
        equipments[tokenId].status = EquipmentStatus.FUNDED;
        equipments[tokenId].updatedAt = block.timestamp;

        emit RentalEnded(tokenId, rental.renter, totalIncome);
    }

    /**
     * @dev 记录维修
     */
    function recordMaintenance(
        uint256 tokenId,
        string memory description,
        uint256 cost,
        string memory serviceProvider
    ) external onlyRole(OPERATOR_ROLE) whenNotPaused {
        require(_ownerOf(tokenId) != address(0), "Equipment does not exist");

        maintenanceRecords[tokenId].push(
            MaintenanceRecord({
                timestamp: block.timestamp,
                description: description,
                cost: cost,
                serviceProvider: serviceProvider,
                isCompleted: true
            })
        );

        equipments[tokenId].totalMaintenanceCost += cost;
        totalMaintenanceCost += cost;
        equipments[tokenId].updatedAt = block.timestamp;

        emit MaintenanceRecorded(tokenId, description, cost, serviceProvider);
    }

    /**
     * @dev 租赁设备（由 LeaseLogic 调用）
     */
    function rentEquipment(uint256 tokenId) external {
        require(_ownerOf(tokenId) != address(0), "Equipment does not exist");
        require(
            equipments[tokenId].status == EquipmentStatus.PURCHASED,
            "Equipment not available for rental"
        );

        equipments[tokenId].status = EquipmentStatus.RENTED;
        equipments[tokenId].updatedAt = block.timestamp;

        emit EquipmentStatusUpdated(
            tokenId,
            EquipmentStatus.PURCHASED,
            EquipmentStatus.RENTED
        );
    }

    /**
     * @dev 终止租赁（由 LeaseLogic 调用）
     */
    function terminateRent(uint256 tokenId) external {
        require(_ownerOf(tokenId) != address(0), "Equipment does not exist");
        require(
            equipments[tokenId].status == EquipmentStatus.RENTED,
            "Equipment not rented"
        );

        equipments[tokenId].status = EquipmentStatus.PURCHASED;
        equipments[tokenId].updatedAt = block.timestamp;

        emit EquipmentStatusUpdated(
            tokenId,
            EquipmentStatus.RENTED,
            EquipmentStatus.PURCHASED
        );
    }

    // ==================== 查询函数 ====================

    /**
     * @dev 获取设备信息
     */
    function getEquipment(
        uint256 tokenId
    ) external view returns (Equipment memory) {
        require(_ownerOf(tokenId) != address(0), "Equipment does not exist");
        return equipments[tokenId];
    }

    /**
     * @dev 获取设备详细信息（兼容 LeaseLogic 接口）
     */
    function getEquipmentDetails(
        uint256 tokenId
    )
        external
        view
        returns (
            string memory name,
            string memory category,
            uint256 totalValue,
            uint256 fundedAmount,
            address companyOwner,
            EquipmentStatus status,
            uint256 annualRent,
            uint256 expectedAPY,
            uint256 createdAt,
            uint256 purchasedAt,
            uint256 rentStartDate,
            string memory metadataURI
        )
    {
        require(_ownerOf(tokenId) != address(0), "Equipment does not exist");

        Equipment memory equipment = equipments[tokenId];
        RentalInfo memory rental = rentalInfo[tokenId];

        return (
            equipment.name,
            equipment.category,
            equipment.currentValue, // 使用当前价值作为总价值
            equipment.totalInvestment, // 使用总投资作为已筹资金额
            equipment.currentOwner, // 使用当前所有者作为公司所有者
            equipment.status,
            calculateAnnualRent(equipment.currentValue), // 计算年租金
            calculateExpectedAPY(
                equipment.currentValue,
                equipment.totalInvestment
            ), // 计算预期APY
            equipment.createdAt,
            equipment.status == EquipmentStatus.PURCHASED
                ? equipment.updatedAt
                : 0, // 购买时间
            rental.isActive ? rental.startTime : 0, // 租赁开始时间
            equipment.metadataURI
        );
    }

    /**
     * @dev 计算年租金（基于设备价值的8-12%）
     */
    function calculateAnnualRent(
        uint256 equipmentValue
    ) internal pure returns (uint256) {
        // 年租金为设备价值的10%
        return (equipmentValue * 10) / 100;
    }

    /**
     * @dev 计算预期APY（基于投资回报）
     */
    function calculateExpectedAPY(
        uint256 equipmentValue,
        uint256 investmentAmount
    ) internal pure returns (uint256) {
        if (investmentAmount == 0) return 0;
        // 预期APY为年租金除以总投资，以基点为单位
        uint256 annualRent = calculateAnnualRent(equipmentValue);
        return (annualRent * 10000) / investmentAmount;
    }

    /**
     * @dev 获取用户的设备列表（分页）
     */
    function getUserEquipments(
        address user,
        uint256 offset,
        uint256 limit
    ) external view returns (uint256[] memory) {
        require(limit <= MAX_PAGE_SIZE, "Limit too large");

        uint256[] memory userEquipmentsList = userEquipments[user];
        uint256 length = userEquipmentsList.length;

        if (offset >= length) {
            return new uint256[](0);
        }

        uint256 end = offset + limit;
        if (end > length) {
            end = length;
        }

        uint256[] memory result = new uint256[](end - offset);
        for (uint256 i = offset; i < end; i++) {
            result[i - offset] = userEquipmentsList[i];
        }

        return result;
    }

    /**
     * @dev 获取分类设备列表（分页）
     */
    function getCategoryEquipments(
        string memory category,
        uint256 offset,
        uint256 limit
    ) external view returns (uint256[] memory) {
        require(limit <= MAX_PAGE_SIZE, "Limit too large");

        uint256[] memory categoryEquipmentsList = categoryEquipments[category];
        uint256 length = categoryEquipmentsList.length;

        if (offset >= length) {
            return new uint256[](0);
        }

        uint256 end = offset + limit;
        if (end > length) {
            end = length;
        }

        uint256[] memory result = new uint256[](end - offset);
        for (uint256 i = offset; i < end; i++) {
            result[i - offset] = categoryEquipmentsList[i];
        }

        return result;
    }

    /**
     * @dev 获取维修记录
     */
    function getMaintenanceRecords(
        uint256 tokenId
    ) external view returns (MaintenanceRecord[] memory) {
        require(_ownerOf(tokenId) != address(0), "Equipment does not exist");
        return maintenanceRecords[tokenId];
    }

    /**
     * @dev 获取租赁信息
     */
    function getRentalInfo(
        uint256 tokenId
    ) external view returns (RentalInfo memory) {
        require(_ownerOf(tokenId) != address(0), "Equipment does not exist");
        return rentalInfo[tokenId];
    }

    /**
     * @dev 获取统计信息
     */
    function getStatistics()
        external
        view
        returns (
            uint256 _totalEquipments,
            uint256 _totalInvestment,
            uint256 _totalRentalIncome,
            uint256 _totalMaintenanceCost
        )
    {
        return (
            totalEquipments,
            totalInvestment,
            totalRentalIncome,
            totalMaintenanceCost
        );
    }

    // ==================== 重写函数 ====================

    /**
     * @dev 重写_update函数以更新设备所有者
     */
    function _update(
        address to,
        uint256 tokenId,
        address auth
    )
        internal
        override(ERC721Upgradeable, ERC721EnumerableUpgradeable)
        returns (address)
    {
        address previousOwner = super._update(to, tokenId, auth);

        // 更新设备所有者
        if (previousOwner != address(0)) {
            equipments[tokenId].currentOwner = to;
            equipments[tokenId].updatedAt = block.timestamp;

            // 更新用户设备列表
            _removeFromUserEquipments(previousOwner, tokenId);
            userEquipments[to].push(tokenId);

            emit EquipmentTransferred(tokenId, previousOwner, to);
        }

        return previousOwner;
    }

    /**
     * @dev 重写_increaseBalance函数
     */
    function _increaseBalance(
        address account,
        uint128 value
    ) internal override(ERC721Upgradeable, ERC721EnumerableUpgradeable) {
        super._increaseBalance(account, value);
    }

    /**
     * @dev 从用户设备列表中移除设备
     */
    function _removeFromUserEquipments(address user, uint256 tokenId) private {
        uint256[] storage userEquipmentsList = userEquipments[user];
        for (uint256 i = 0; i < userEquipmentsList.length; i++) {
            if (userEquipmentsList[i] == tokenId) {
                userEquipmentsList[i] = userEquipmentsList[
                    userEquipmentsList.length - 1
                ];
                userEquipmentsList.pop();
                break;
            }
        }
    }

    /**
     * @dev 暂停合约
     */
    function pause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _pause();
    }

    /**
     * @dev 取消暂停
     */
    function unpause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _unpause();
    }

    /**
     * @dev 授权升级
     */
    function _authorizeUpgrade(
        address newImplementation
    ) internal override onlyRole(DEFAULT_ADMIN_ROLE) {}

    /**
     * @dev 重写supportsInterface
     */
    function supportsInterface(
        bytes4 interfaceId
    )
        public
        view
        override(
            ERC721Upgradeable,
            ERC721URIStorageUpgradeable,
            ERC721EnumerableUpgradeable,
            AccessControlUpgradeable
        )
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }

    /**
     * @dev 重写tokenURI
     */
    function tokenURI(
        uint256 tokenId
    )
        public
        view
        override(ERC721Upgradeable, ERC721URIStorageUpgradeable)
        returns (string memory)
    {
        return super.tokenURI(tokenId);
    }
}
