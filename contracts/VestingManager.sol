// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title VestingManager
 * @dev 管理WLNK代币的归属时间表和释放
 *
 * 分配计划（2026-2035年，10年释放）:
 * - 创始人/团队: 20M (每人10M，共2人) - 立即释放
 * - 投资者: 20M - 10年线性释放
 * - 生态系统: 40M - 10年线性释放
 * - 国库: 15M - 立即释放
 * - 市场: 5M - 按特定年份释放
 * 总计: 100M
 */
contract VestingManager is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public wlnkToken;
    bool private tokenSet;

    // 归属类型
    enum VestingType {
        FOUNDER, // 创始人 - 立即释放
        INVESTOR, // 投资者 - 线性释放
        ECOSYSTEM, // 生态系统 - 线性释放
        TREASURY, // 国库 - 立即释放
        MARKETING // 市场 - 按年份释放
    }

    // 归属计划结构
    struct VestingSchedule {
        VestingType vestingType;
        uint256 totalAmount; // 总分配金额
        uint256 releasedAmount; // 已释放金额
        uint256 startTime; // 开始时间
        bool isActive; // 是否激活
    }

    // 市场营销年份释放计划
    uint256[] public marketingYears = [2026, 2028, 2030, 2032, 2034];
    uint256 public constant MARKETING_AMOUNT_PER_YEAR = 1_000_000 * 10 ** 18; // 1M

    // 时间常量
    uint256 public constant VESTING_DURATION = 10 * 365 days; // 10年
    uint256 public vestingStartTime;

    // 分配金额常量
    uint256 public constant FOUNDER_ALLOCATION = 10_000_000 * 10 ** 18; // 10M 每人
    uint256 public constant INVESTOR_ALLOCATION = 20_000_000 * 10 ** 18; // 20M
    uint256 public constant ECOSYSTEM_ALLOCATION = 40_000_000 * 10 ** 18; // 40M
    uint256 public constant TREASURY_ALLOCATION = 15_000_000 * 10 ** 18; // 15M
    uint256 public constant MARKETING_ALLOCATION = 5_000_000 * 10 ** 18; // 5M

    // 受益人地址映射到归属计划
    mapping(address => VestingSchedule) public vestingSchedules;

    // 已添加的受益人列表
    address[] public beneficiaries;

    // 事件
    event VestingScheduleCreated(
        address indexed beneficiary,
        VestingType vestingType,
        uint256 amount
    );
    event TokensReleased(address indexed beneficiary, uint256 amount);
    event VestingStartTimeSet(uint256 startTime);
    event TokenSet(address indexed tokenAddress);
    event EmergencyRelease(
        address indexed beneficiary,
        uint256 amount,
        string reason
    );

    /**
     * @dev 构造函数
     * @param _wlnkToken WLNK代币地址（可以是零地址，稍后设置）
     * @param _vestingStartTime 归属开始时间
     */
    constructor(
        address _wlnkToken,
        uint256 _vestingStartTime
    ) Ownable(msg.sender) {
        vestingStartTime = _vestingStartTime;

        if (_wlnkToken != address(0)) {
            wlnkToken = IERC20(_wlnkToken);
            tokenSet = true;
            emit TokenSet(_wlnkToken);
        }

        emit VestingStartTimeSet(_vestingStartTime);
    }

    /**
     * @dev 设置token地址（如果构造函数中未设置）
     * @param _wlnkToken WLNK代币地址
     */
    function setToken(address _wlnkToken) external onlyOwner {
        require(!tokenSet, "Token already set");
        require(_wlnkToken != address(0), "Invalid token address");
        wlnkToken = IERC20(_wlnkToken);
        tokenSet = true;
        emit TokenSet(_wlnkToken);
    }

    /**
     * @dev 为受益人创建归属计划
     * @param beneficiary 受益人地址
     * @param vestingType 归属类型
     */
    function createVestingSchedule(
        address beneficiary,
        VestingType vestingType
    ) external onlyOwner {
        require(tokenSet, "Token not set");
        require(beneficiary != address(0), "Invalid beneficiary");
        require(
            !vestingSchedules[beneficiary].isActive,
            "Schedule already exists"
        );

        uint256 amount;

        if (vestingType == VestingType.FOUNDER) {
            amount = FOUNDER_ALLOCATION;
        } else if (vestingType == VestingType.INVESTOR) {
            amount = INVESTOR_ALLOCATION;
        } else if (vestingType == VestingType.ECOSYSTEM) {
            amount = ECOSYSTEM_ALLOCATION;
        } else if (vestingType == VestingType.TREASURY) {
            amount = TREASURY_ALLOCATION;
        } else if (vestingType == VestingType.MARKETING) {
            amount = MARKETING_ALLOCATION;
        }

        vestingSchedules[beneficiary] = VestingSchedule({
            vestingType: vestingType,
            totalAmount: amount,
            releasedAmount: 0,
            startTime: vestingStartTime,
            isActive: true
        });

        beneficiaries.push(beneficiary);

        emit VestingScheduleCreated(beneficiary, vestingType, amount);
    }

    /**
     * @dev 计算可释放的代币数量
     * @param beneficiary 受益人地址
     */
    function calculateReleasableAmount(
        address beneficiary
    ) public view returns (uint256) {
        VestingSchedule memory schedule = vestingSchedules[beneficiary];

        if (!schedule.isActive) {
            return 0;
        }

        if (block.timestamp < schedule.startTime) {
            return 0;
        }

        uint256 vestedAmount = calculateVestedAmount(beneficiary);

        // 安全检查，防止下溢
        if (vestedAmount <= schedule.releasedAmount) {
            return 0;
        }

        return vestedAmount - schedule.releasedAmount;
    }

    /**
     * @dev 计算已归属的代币数量
     * @param beneficiary 受益人地址
     */
    function calculateVestedAmount(
        address beneficiary
    ) public view returns (uint256) {
        VestingSchedule memory schedule = vestingSchedules[beneficiary];

        if (!schedule.isActive) {
            return 0;
        }

        // 如果还未开始归属，返回0
        if (block.timestamp < schedule.startTime) {
            return 0;
        }

        // 创始人和国库：立即全部释放
        if (
            schedule.vestingType == VestingType.FOUNDER ||
            schedule.vestingType == VestingType.TREASURY
        ) {
            return schedule.totalAmount;
        }

        // 市场营销：按年份释放
        if (schedule.vestingType == VestingType.MARKETING) {
            return calculateMarketingVested();
        }

        // 投资者和生态系统：线性释放
        if (
            schedule.vestingType == VestingType.INVESTOR ||
            schedule.vestingType == VestingType.ECOSYSTEM
        ) {
            return calculateLinearVested(schedule);
        }

        return 0;
    }

    /**
     * @dev 计算市场营销已归属金额
     */
    function calculateMarketingVested() internal view returns (uint256) {
        uint256 vestedAmount = 0;

        // 使用更安全的年份计算方法
        // 从 vestingStartTime 计算经过的年份
        if (block.timestamp < vestingStartTime) {
            return 0;
        }

        uint256 yearsElapsed = (block.timestamp - vestingStartTime) / 365 days;
        uint256 currentYear = 2026 + yearsElapsed; // 2026 是起始年份

        for (uint256 i = 0; i < marketingYears.length; i++) {
            if (currentYear >= marketingYears[i]) {
                vestedAmount += MARKETING_AMOUNT_PER_YEAR;
            }
        }

        // 确保不超过总分配
        if (vestedAmount > MARKETING_ALLOCATION) {
            vestedAmount = MARKETING_ALLOCATION;
        }

        return vestedAmount;
    }

    /**
     * @dev 计算线性归属金额
     */
    function calculateLinearVested(
        VestingSchedule memory schedule
    ) internal view returns (uint256) {
        // 如果超过归属期限，返回全部金额
        if (block.timestamp >= schedule.startTime + VESTING_DURATION) {
            return schedule.totalAmount;
        }

        // 计算已经过的时间
        uint256 timeElapsed = block.timestamp - schedule.startTime;

        // 线性计算已归属金额
        uint256 vestedAmount = (schedule.totalAmount * timeElapsed) /
            VESTING_DURATION;

        // 确保不超过总金额
        if (vestedAmount > schedule.totalAmount) {
            vestedAmount = schedule.totalAmount;
        }

        return vestedAmount;
    }

    /**
     * @dev 释放代币给受益人
     */
    function release() external nonReentrant {
        require(tokenSet, "Token not set");
        uint256 releasableAmount = calculateReleasableAmount(msg.sender);
        require(releasableAmount > 0, "No tokens to release");

        VestingSchedule storage schedule = vestingSchedules[msg.sender];
        schedule.releasedAmount += releasableAmount;

        wlnkToken.safeTransfer(msg.sender, releasableAmount);

        emit TokensReleased(msg.sender, releasableAmount);
    }

    /**
     * @dev 获取受益人信息（优化版，防止revert）
     */
    function getVestingInfo(
        address beneficiary
    )
        external
        view
        returns (
            VestingType vestingType,
            uint256 totalAmount,
            uint256 releasedAmount,
            uint256 releasableAmount,
            uint256 vestedAmount,
            uint256 startTime,
            bool isActive
        )
    {
        VestingSchedule memory schedule = vestingSchedules[beneficiary];

        // 如果计划未激活，返回默认值
        if (!schedule.isActive) {
            return (VestingType.FOUNDER, 0, 0, 0, 0, 0, false);
        }

        // 使用 try-catch 模式获取计算值（在view函数中不能使用try-catch，所以要确保函数不会revert）
        uint256 _vestedAmount = calculateVestedAmount(beneficiary);
        uint256 _releasableAmount = calculateReleasableAmount(beneficiary);

        return (
            schedule.vestingType,
            schedule.totalAmount,
            schedule.releasedAmount,
            _releasableAmount,
            _vestedAmount,
            schedule.startTime,
            schedule.isActive
        );
    }

    /**
     * @dev 获取所有受益人地址
     */
    function getAllBeneficiaries() external view returns (address[] memory) {
        return beneficiaries;
    }

    /**
     * @dev 更新归属开始时间（仅在归属开始前可调用）
     */
    function updateVestingStartTime(uint256 newStartTime) external onlyOwner {
        require(block.timestamp < vestingStartTime, "Vesting already started");
        vestingStartTime = newStartTime;

        // 更新所有现有schedule的开始时间
        for (uint256 i = 0; i < beneficiaries.length; i++) {
            address beneficiary = beneficiaries[i];
            if (vestingSchedules[beneficiary].isActive) {
                vestingSchedules[beneficiary].startTime = newStartTime;
            }
        }

        emit VestingStartTimeSet(newStartTime);
    }

    /**
     * @dev 紧急释放功能
     */
    function emergencyRelease(
        address beneficiary,
        uint256 amount,
        string calldata reason
    ) external onlyOwner nonReentrant {
        require(tokenSet, "Token not set");
        require(beneficiary != address(0), "Invalid beneficiary");
        require(amount > 0, "Invalid amount");
        require(vestingSchedules[beneficiary].isActive, "No active schedule");

        VestingSchedule storage schedule = vestingSchedules[beneficiary];
        require(
            schedule.releasedAmount + amount <= schedule.totalAmount,
            "Exceeds total allocation"
        );

        schedule.releasedAmount += amount;
        wlnkToken.safeTransfer(beneficiary, amount);

        emit EmergencyRelease(beneficiary, amount, reason);
        emit TokensReleased(beneficiary, amount);
    }

    /**
     * @dev 批量释放
     */
    function batchRelease(
        address[] calldata beneficiaryAddresses
    ) external onlyOwner nonReentrant {
        require(tokenSet, "Token not set");
        require(beneficiaryAddresses.length > 0, "Empty array");
        require(beneficiaryAddresses.length <= 50, "Too many addresses");

        for (uint256 i = 0; i < beneficiaryAddresses.length; i++) {
            address beneficiary = beneficiaryAddresses[i];
            uint256 releasableAmount = calculateReleasableAmount(beneficiary);

            if (releasableAmount > 0) {
                VestingSchedule storage schedule = vestingSchedules[
                    beneficiary
                ];
                schedule.releasedAmount += releasableAmount;
                wlnkToken.safeTransfer(beneficiary, releasableAmount);
                emit TokensReleased(beneficiary, releasableAmount);
            }
        }
    }

    /**
     * @dev 检查代币是否可交易
     */
    function checkTradableStatus(
        address beneficiary
    ) external view returns (bool canTrade, uint256 tradableAmount) {
        require(tokenSet, "Token not set");
        tradableAmount = wlnkToken.balanceOf(beneficiary);
        canTrade = tradableAmount > 0;
        return (canTrade, tradableAmount);
    }

    /**
     * @dev 获取合约中剩余的总代币数量
     */
    function getRemainingTokens() external view returns (uint256) {
        require(tokenSet, "Token not set");
        return wlnkToken.balanceOf(address(this));
    }

    /**
     * @dev 获取受益人的完整交易信息
     */
    function getTradingInfo(
        address beneficiary
    )
        external
        view
        returns (
            uint256 walletBalance,
            uint256 lockedAmount,
            uint256 releasableAmount,
            bool canTradeNow
        )
    {
        require(tokenSet, "Token not set");
        VestingSchedule memory schedule = vestingSchedules[beneficiary];

        walletBalance = wlnkToken.balanceOf(beneficiary);
        uint256 vestedAmount = calculateVestedAmount(beneficiary);

        if (schedule.totalAmount > vestedAmount) {
            lockedAmount = schedule.totalAmount - vestedAmount;
        } else {
            lockedAmount = 0;
        }

        releasableAmount = calculateReleasableAmount(beneficiary);
        canTradeNow = walletBalance > 0;

        return (walletBalance, lockedAmount, releasableAmount, canTradeNow);
    }

    /**
     * @dev 调试函数：获取当前区块时间和归属开始时间
     */
    function getTimeInfo()
        external
        view
        returns (uint256 currentTime, uint256 vestingStart, bool vestingStarted)
    {
        return (
            block.timestamp,
            vestingStartTime,
            block.timestamp >= vestingStartTime
        );
    }
}
