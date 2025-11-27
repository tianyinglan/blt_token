// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/utils/ReentrancyGuardUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/AccessControlUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

// USDRWA接口
interface IUSDRWA is IERC20 {
    function totalSupply() external view returns (uint256);

    function balanceOf(address account) external view returns (uint256);

    function transfer(address to, uint256 amount) external returns (bool);

    function transferFrom(
        address from,
        address to,
        uint256 amount
    ) external returns (bool);
}

// 设备NFT接口
interface IEquipmentNFT {
    struct Equipment {
        string name;
        string category;
        uint256 totalValue;
        uint256 fundedAmount;
        address companyOwner;
        bool isFullyFunded;
        bool isRented;
        uint256 annualRent;
        uint256 createdAt;
    }

    function getEquipmentDetails(
        uint256 tokenId
    ) external view returns (Equipment memory);
}

/**
 * @title TreasuryManager - USDRWA资金管理合约
 * @notice 完整的资金流转管理（所有流转使用USDRWA）：
 * 1. 用户投资设备：99%→租赁公司，1%→平台
 * 2. 用户投资理财：100%→理财账户
 * 3. 租金分配：2%维修，10%折旧，8%投资人
 * 4. 理财收益：80%返还本金账户，20%→平台
 */
contract TreasuryManager is
    Initializable,
    UUPSUpgradeable,
    ReentrancyGuardUpgradeable,
    AccessControlUpgradeable,
    OwnableUpgradeable
{
    using SafeERC20 for IUSDRWA;

    // ==================== 角色定义 ====================
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant OPERATOR_ROLE = keccak256("OPERATOR_ROLE");
    bytes32 public constant COMPANY_ROLE = keccak256("COMPANY_ROLE");

    // ==================== 核心代币 ====================
    IUSDRWA public usdrwaToken;
    address public equipmentNFT;

    // ==================== 平台账户 ====================
    address public platformPrivateAccount; // 平台私有多签账户
    address public maintenanceAccount; // 维修账户
    address public depreciationAccount; // 折旧账户
    address public yieldAccount; // 理财账户

    // ==================== 分配比例常量 ====================
    uint256 public constant EQUIPMENT_INVESTMENT_TO_COMPANY = 9900; // 99%给租赁公司
    uint256 public constant EQUIPMENT_INVESTMENT_TO_PLATFORM = 100; // 1%给平台

    uint256 public constant RENT_TO_MAINTENANCE = 1000; // 10%维修
    uint256 public constant RENT_TO_DEPRECIATION = 5000; // 50%折旧
    uint256 public constant RENT_TO_YIELD_POOL = 4000; // 40%进入Yield Pool（由后端分配给投资者）

    uint256 public constant YIELD_TO_PLATFORM = 2000; // 20%给平台
    uint256 public constant YIELD_TO_SOURCE = 8000; // 80%返还本金账户

    uint256 public constant BASIS_POINTS = 10000;

    // ==================== 账户余额跟踪 ====================
    mapping(address => uint256) public accountBalances; // 账户余额（USDRWA）
    mapping(address => uint256) public companyYieldFunds; // 租赁公司在理财中的资金
    mapping(uint256 => uint256) public equipmentDepreciationInYield; // 设备折旧在理财中的资金

    // ==================== 投资记录 ====================
    struct EquipmentInvestment {
        uint256 equipmentId;
        address investor;
        uint256 usdrwaAmount;
        uint256 timestamp;
    }

    struct YieldInvestment {
        address investor;
        uint256 usdrwaAmount;
        uint256 timestamp;
    }

    mapping(uint256 => EquipmentInvestment[]) public equipmentInvestments; // equipmentId => investments
    mapping(address => YieldInvestment[]) public userYieldInvestments; // user => investments
    mapping(address => uint256) public userTotalYieldInvestment; // 用户在理财中的总投资

    // ==================== 租赁公司管理 ====================
    struct CompanyAccount {
        address account;
        bool isActive;
        uint256 totalReceived; // 从设备投资收到的总金额
        uint256 totalInYield; // 在理财中的金额
        uint256 equipmentsPurchased; // 已购买设备数量
        uint256 registeredAt;
    }

    mapping(address => CompanyAccount) public companies;
    address[] public allCompanies;

    // ==================== 设备租金记录 ====================
    struct RentPayment {
        uint256 equipmentId;
        uint256 totalAmount;
        uint256 toMaintenance;
        uint256 toDepreciation;
        uint256 toYieldPool; // 修改字段名：toInvestor -> toYieldPool
        uint256 timestamp;
    }

    mapping(uint256 => RentPayment[]) public equipmentRentHistory;
    mapping(uint256 => uint256) public equipmentTotalRentCollected;

    // ==================== 理财收益记录 ====================
    enum YieldSourceType {
        USER_DIRECT, // 用户直接理财投资
        COMPANY_IDLE, // 租赁公司闲置资金
        DEPRECIATION_FUND // 折旧基金
    }

    struct YieldDistribution {
        YieldSourceType sourceType;
        uint256 totalYield;
        uint256 toPlatform;
        uint256 toSource;
        uint256 timestamp;
        bytes32 sourceId; // 来源标识（公司地址或设备ID的hash）
    }

    YieldDistribution[] public yieldHistory;

    // ==================== 事件定义 ====================
    event EquipmentInvested(
        uint256 indexed equipmentId,
        address indexed investor,
        uint256 usdrwaAmount,
        uint256 toCompany,
        uint256 toPlatform
    );

    event YieldInvested(address indexed investor, uint256 usdrwaAmount);

    event RentDistributed(
        uint256 indexed equipmentId,
        uint256 totalRent,
        uint256 toMaintenance,
        uint256 toDepreciation,
        uint256 toYieldPool // 修改参数名：toInvestor -> toYieldPool
    );

    event YieldDistributed(
        YieldSourceType indexed sourceType,
        bytes32 indexed sourceId,
        uint256 totalYield,
        uint256 toPlatform,
        uint256 toSource
    );

    event MaintenanceFundAllocated(
        uint256 indexed equipmentId,
        uint256 amount,
        address indexed maintenanceAccount
    );

    event CompanyRegistered(address indexed company, uint256 timestamp);
    event CompanyFundsToYield(address indexed company, uint256 amount);
    event CompanyEquipmentPurchased(
        address indexed company,
        uint256 equipmentId,
        uint256 amount
    );
    event DepreciationToYield(uint256 indexed equipmentId, uint256 amount);

    // ==================== 初始化 ====================
    function initialize(
        address _usdrwaToken,
        address _equipmentNFT,
        address _platformPrivateAccount,
        address _maintenanceAccount,
        address _depreciationAccount,
        address _yieldAccount
    ) public initializer {
        __ReentrancyGuard_init();
        __AccessControl_init();
        __Ownable_init(msg.sender);
        __UUPSUpgradeable_init();

        require(_usdrwaToken != address(0), "Invalid USDRWA address");
        require(_equipmentNFT != address(0), "Invalid NFT address");
        require(
            _platformPrivateAccount != address(0),
            "Invalid platform account"
        );

        usdrwaToken = IUSDRWA(_usdrwaToken);
        equipmentNFT = _equipmentNFT;
        platformPrivateAccount = _platformPrivateAccount;
        maintenanceAccount = _maintenanceAccount;
        depreciationAccount = _depreciationAccount;
        yieldAccount = _yieldAccount;

        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
        _grantRole(OPERATOR_ROLE, msg.sender);
    }

    // ==================== 租赁公司管理 ====================

    /**
     * @dev 注册租赁公司
     */
    function registerCompany(address company) external onlyRole(ADMIN_ROLE) {
        require(company != address(0), "Invalid company address");
        require(!companies[company].isActive, "Company already registered");

        companies[company] = CompanyAccount({
            account: company,
            isActive: true,
            totalReceived: 0,
            totalInYield: 0,
            equipmentsPurchased: 0,
            registeredAt: block.timestamp
        });

        allCompanies.push(company);
        _grantRole(COMPANY_ROLE, company);

        emit CompanyRegistered(company, block.timestamp);
    }

    // ==================== 用户投资功能 ====================

    /**
     * @dev 用户投资设备（99%给租赁公司，1%给平台）
     * @param equipmentId 设备ID
     * @param usdrwaAmount USDRWA投资金额
     * @param company 接收资金的租赁公司
     */
    function investInEquipment(
        uint256 equipmentId,
        uint256 usdrwaAmount,
        address company
    ) external nonReentrant {
        require(usdrwaAmount > 0, "Amount must be greater than 0");
        require(companies[company].isActive, "Company not registered");

        // 转入USDRWA到合约
        usdrwaToken.safeTransferFrom(msg.sender, address(this), usdrwaAmount);

        // 计算分配
        uint256 toCompany = (usdrwaAmount * EQUIPMENT_INVESTMENT_TO_COMPANY) /
            BASIS_POINTS;
        uint256 toPlatform = usdrwaAmount - toCompany;

        // 分配资金到虚拟账户
        accountBalances[company] += toCompany;
        accountBalances[platformPrivateAccount] += toPlatform;

        // 更新租赁公司记录
        companies[company].totalReceived += toCompany;

        // 记录投资
        equipmentInvestments[equipmentId].push(
            EquipmentInvestment({
                equipmentId: equipmentId,
                investor: msg.sender,
                usdrwaAmount: usdrwaAmount,
                timestamp: block.timestamp
            })
        );

        emit EquipmentInvested(
            equipmentId,
            msg.sender,
            usdrwaAmount,
            toCompany,
            toPlatform
        );
    }

    /**
     * @dev 用户直接投资理财（100%进入理财账户）
     * @param usdrwaAmount USDRWA投资金额
     */
    function investInYield(uint256 usdrwaAmount) external nonReentrant {
        require(usdrwaAmount > 0, "Amount must be greater than 0");

        // 转入USDRWA到合约
        usdrwaToken.safeTransferFrom(msg.sender, address(this), usdrwaAmount);

        // 全部进入理财账户
        accountBalances[yieldAccount] += usdrwaAmount;
        userTotalYieldInvestment[msg.sender] += usdrwaAmount;

        // 记录投资
        userYieldInvestments[msg.sender].push(
            YieldInvestment({
                investor: msg.sender,
                usdrwaAmount: usdrwaAmount,
                timestamp: block.timestamp
            })
        );

        emit YieldInvested(msg.sender, usdrwaAmount);
    }

    // ==================== 租赁公司操作 ====================

    /**
     * @dev 租赁公司将闲置资金投入理财
     * @param amount 投入金额
     */
    function companyDepositToYield(
        uint256 amount
    ) external onlyRole(COMPANY_ROLE) nonReentrant {
        require(amount > 0, "Amount must be greater than 0");
        require(accountBalances[msg.sender] >= amount, "Insufficient balance");

        accountBalances[msg.sender] -= amount;
        accountBalances[yieldAccount] += amount;
        companyYieldFunds[msg.sender] += amount;
        companies[msg.sender].totalInYield += amount;

        emit CompanyFundsToYield(msg.sender, amount);
    }

    /**
     * @dev 租赁公司购买设备（从账户余额中扣除）
     * @param equipmentId 设备ID
     * @param amount 购买金额
     */
    function companyPurchaseEquipment(
        uint256 equipmentId,
        uint256 amount
    ) external onlyRole(COMPANY_ROLE) nonReentrant {
        require(amount > 0, "Amount must be greater than 0");
        require(accountBalances[msg.sender] >= amount, "Insufficient balance");

        accountBalances[msg.sender] -= amount;
        companies[msg.sender].equipmentsPurchased++;

        // 实际支付给设备供应商（这里简化处理，转到owner）
        usdrwaToken.safeTransfer(owner(), amount);

        emit CompanyEquipmentPurchased(msg.sender, equipmentId, amount);
    }

    // ==================== 租金分配 ====================

    /**
     * @dev 分配设备租金（10%维修 + 50%折旧 + 40%进入Yield Pool）
     * @param equipmentId 设备ID
     * @param totalRent 总租金（USDRWA）
     */
    function distributeRent(
        uint256 equipmentId,
        uint256 totalRent
    ) external onlyRole(OPERATOR_ROLE) nonReentrant {
        require(totalRent > 0, "Rent must be greater than 0");

        // 接收租金（USDRWA）
        usdrwaToken.safeTransferFrom(msg.sender, address(this), totalRent);

        // 计算分配
        uint256 toMaintenance = (totalRent * RENT_TO_MAINTENANCE) /
            BASIS_POINTS;
        uint256 toDepreciation = (totalRent * RENT_TO_DEPRECIATION) /
            BASIS_POINTS;
        uint256 toYieldPool = (totalRent * RENT_TO_YIELD_POOL) / BASIS_POINTS;

        // 分配到对应账户
        accountBalances[maintenanceAccount] += toMaintenance;
        accountBalances[depreciationAccount] += toDepreciation;
        accountBalances[yieldAccount] += toYieldPool; // 进入Yield Pool，由后端分配

        // 记录租金支付
        equipmentRentHistory[equipmentId].push(
            RentPayment({
                equipmentId: equipmentId,
                totalAmount: totalRent,
                toMaintenance: toMaintenance,
                toDepreciation: toDepreciation,
                toYieldPool: toYieldPool, // 修改字段名
                timestamp: block.timestamp
            })
        );

        equipmentTotalRentCollected[equipmentId] += totalRent;

        emit RentDistributed(
            equipmentId,
            totalRent,
            toMaintenance,
            toDepreciation,
            toYieldPool
        );
    }

    /**
     * @dev 将折旧账户资金投入理财
     * @param equipmentId 设备ID
     * @param amount 投入金额
     */
    function depreciationToYield(
        uint256 equipmentId,
        uint256 amount
    ) external onlyRole(OPERATOR_ROLE) nonReentrant {
        require(amount > 0, "Amount must be greater than 0");
        require(
            accountBalances[depreciationAccount] >= amount,
            "Insufficient depreciation balance"
        );

        accountBalances[depreciationAccount] -= amount;
        accountBalances[yieldAccount] += amount;
        equipmentDepreciationInYield[equipmentId] += amount;

        emit DepreciationToYield(equipmentId, amount);
    }

    // ==================== 理财收益分配 ====================

    /**
     * @dev 分配用户直接理财的收益（80%返还投资人，20%给平台）
     * @param totalYield 总收益（USDRWA）
     */
    function distributeUserYieldRewards(
        uint256 totalYield
    ) external onlyRole(OPERATOR_ROLE) nonReentrant {
        require(totalYield > 0, "Yield must be greater than 0");

        usdrwaToken.safeTransferFrom(msg.sender, address(this), totalYield);

        uint256 toPlatform = (totalYield * YIELD_TO_PLATFORM) / BASIS_POINTS;
        uint256 toInvestor = totalYield - toPlatform;

        accountBalances[platformPrivateAccount] += toPlatform;
        accountBalances[yieldAccount] += toInvestor;

        yieldHistory.push(
            YieldDistribution({
                sourceType: YieldSourceType.USER_DIRECT,
                totalYield: totalYield,
                toPlatform: toPlatform,
                toSource: toInvestor,
                timestamp: block.timestamp,
                sourceId: bytes32(0)
            })
        );

        emit YieldDistributed(
            YieldSourceType.USER_DIRECT,
            bytes32(0),
            totalYield,
            toPlatform,
            toInvestor
        );
    }

    /**
     * @dev 分配租赁公司理财收益（80%返还公司，20%给平台）
     * @param company 租赁公司地址
     * @param totalYield 总收益（USDRWA）
     */
    function distributeCompanyYieldRewards(
        address company,
        uint256 totalYield
    ) external onlyRole(OPERATOR_ROLE) nonReentrant {
        require(totalYield > 0, "Yield must be greater than 0");
        require(companies[company].isActive, "Company not registered");

        usdrwaToken.safeTransferFrom(msg.sender, address(this), totalYield);

        uint256 toPlatform = (totalYield * YIELD_TO_PLATFORM) / BASIS_POINTS;
        uint256 toCompany = totalYield - toPlatform;

        accountBalances[platformPrivateAccount] += toPlatform;
        accountBalances[company] += toCompany;

        yieldHistory.push(
            YieldDistribution({
                sourceType: YieldSourceType.COMPANY_IDLE,
                totalYield: totalYield,
                toPlatform: toPlatform,
                toSource: toCompany,
                timestamp: block.timestamp,
                sourceId: keccak256(abi.encodePacked(company))
            })
        );

        emit YieldDistributed(
            YieldSourceType.COMPANY_IDLE,
            keccak256(abi.encodePacked(company)),
            totalYield,
            toPlatform,
            toCompany
        );
    }

    /**
     * @dev 分配折旧基金理财收益（80%返还折旧账户，20%给平台）
     * @param totalYield 总收益（USDRWA）
     */
    function distributeDepreciationYieldRewards(
        uint256 totalYield
    ) external onlyRole(OPERATOR_ROLE) nonReentrant {
        require(totalYield > 0, "Yield must be greater than 0");

        usdrwaToken.safeTransferFrom(msg.sender, address(this), totalYield);

        uint256 toPlatform = (totalYield * YIELD_TO_PLATFORM) / BASIS_POINTS;
        uint256 toDepreciation = totalYield - toPlatform;

        accountBalances[platformPrivateAccount] += toPlatform;
        accountBalances[depreciationAccount] += toDepreciation;

        yieldHistory.push(
            YieldDistribution({
                sourceType: YieldSourceType.DEPRECIATION_FUND,
                totalYield: totalYield,
                toPlatform: toPlatform,
                toSource: toDepreciation,
                timestamp: block.timestamp,
                sourceId: bytes32(0)
            })
        );

        emit YieldDistributed(
            YieldSourceType.DEPRECIATION_FUND,
            bytes32(0),
            totalYield,
            toPlatform,
            toDepreciation
        );
    }

    // ==================== 内部辅助函数 ====================

    /**
     * @dev 分配收益给设备投资人
     */
    /**
     * @dev 将投资收益分配给投资人（已弃用 - 现在由后端系统处理）
     * @dev 保留此函数以备将来可能的链上分配需求
     * @param equipmentId 设备ID
     * @param totalAmount 总金额
     */
    function _distributeToInvestors(
        uint256 equipmentId,
        uint256 totalAmount
    ) private {
        // 此函数已弃用，租金现在进入 Yield Pool
        // 由后端系统使用时间加权算法进行分配
        // 保留代码结构以备将来使用

        /* 原始代码（已注释）
        EquipmentInvestment[] memory investments = equipmentInvestments[
            equipmentId
        ];

        if (investments.length == 0) {
            return; // 没有投资人，直接返回
        }

        // 计算总投资金额
        uint256 totalInvestment = 0;
        for (uint256 i = 0; i < investments.length; i++) {
            totalInvestment += investments[i].usdrwaAmount;
        }

        // 按投资比例分配收益
        for (uint256 i = 0; i < investments.length; i++) {
            uint256 investorShare = (totalAmount *
                investments[i].usdrwaAmount) / totalInvestment;
            accountBalances[investments[i].investor] += investorShare;
        }
        */
    }

    // ==================== 查询函数 ====================

    function getAccountBalance(
        address account
    ) external view returns (uint256) {
        return accountBalances[account];
    }

    function getCompanyInfo(
        address company
    ) external view returns (CompanyAccount memory) {
        return companies[company];
    }

    function getAllCompanies() external view returns (address[] memory) {
        return allCompanies;
    }

    function getEquipmentInvestments(
        uint256 equipmentId
    ) external view returns (EquipmentInvestment[] memory) {
        return equipmentInvestments[equipmentId];
    }

    function getUserYieldInvestments(
        address user
    ) external view returns (YieldInvestment[] memory) {
        return userYieldInvestments[user];
    }

    function getEquipmentRentHistory(
        uint256 equipmentId
    ) external view returns (RentPayment[] memory) {
        return equipmentRentHistory[equipmentId];
    }

    function getYieldHistory()
        external
        view
        returns (YieldDistribution[] memory)
    {
        return yieldHistory;
    }

    // ==================== 提取函数 ====================

    /**
     * @dev 用户提取余额（USDRWA）
     */
    function withdraw(uint256 amount) external nonReentrant {
        require(amount > 0, "Amount must be greater than 0");
        require(accountBalances[msg.sender] >= amount, "Insufficient balance");

        accountBalances[msg.sender] -= amount;
        usdrwaToken.safeTransfer(msg.sender, amount);
    }

    /**
     * @dev 租赁公司提取余额（USDRWA）
     */
    function companyWithdraw(
        uint256 amount
    ) external onlyRole(COMPANY_ROLE) nonReentrant {
        require(amount > 0, "Amount must be greater than 0");
        require(accountBalances[msg.sender] >= amount, "Insufficient balance");

        accountBalances[msg.sender] -= amount;
        usdrwaToken.safeTransfer(msg.sender, amount);
    }

    // ==================== 管理员函数 ====================

    function setPlatformPrivateAccount(address newAccount) external onlyOwner {
        require(newAccount != address(0), "Invalid address");
        platformPrivateAccount = newAccount;
    }

    function setEquipmentNFT(address _equipmentNFT) external onlyOwner {
        require(_equipmentNFT != address(0), "Invalid address");
        equipmentNFT = _equipmentNFT;
    }

    /**
     * @dev 分配维修资金 - 从Treasury转USDRWA到维修账户
     * @param equipmentId 设备ID
     * @param amount 维修金额
     */
    function allocateMaintenanceFund(
        uint256 equipmentId,
        uint256 amount
    ) external onlyRole(OPERATOR_ROLE) nonReentrant {
        require(amount > 0, "Amount must be greater than 0");
        require(
            usdrwaToken.balanceOf(address(this)) >= amount,
            "Insufficient treasury balance"
        );

        // 从Treasury合约转USDRWA到维修账户
        usdrwaToken.safeTransfer(maintenanceAccount, amount);

        // 更新维修账户余额
        accountBalances[maintenanceAccount] -= amount;

        emit MaintenanceFundAllocated(equipmentId, amount, maintenanceAccount);
    }

    function emergencyWithdraw(
        address token,
        address to,
        uint256 amount
    ) external onlyRole(ADMIN_ROLE) nonReentrant {
        IERC20(token).transfer(to, amount);
    }

    // ==================== UUPS升级授权 ====================

    /**
     * @dev 授权升级函数 - 只有管理员可以升级合约
     */
    function _authorizeUpgrade(
        address newImplementation
    ) internal override onlyRole(ADMIN_ROLE) {}
}
