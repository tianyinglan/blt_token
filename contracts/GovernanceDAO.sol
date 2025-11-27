// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/governance/GovernorUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/governance/extensions/GovernorSettingsUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/governance/extensions/GovernorCountingSimpleUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/governance/extensions/GovernorVotesUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/governance/extensions/GovernorTimelockControlUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/governance/TimelockControllerUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import "@openzeppelin/contracts/governance/IGovernor.sol";
import "@openzeppelin/contracts/governance/TimelockController.sol";

/**
 * @title WLNKGovernanceDAO
 * @dev WLNK 代币的去中心化自治组织（DAO）治理合约
 */
contract WLNKGovernanceDAO is
    Initializable,
    UUPSUpgradeable,
    GovernorUpgradeable,
    GovernorSettingsUpgradeable,
    GovernorCountingSimpleUpgradeable,
    GovernorVotesUpgradeable,
    GovernorTimelockControlUpgradeable,
    OwnableUpgradeable
{
    // ========== 治理参数常量 ==========
    uint256 public constant PROPOSAL_THRESHOLD = 1_000_000 * 10 ** 18; // 100万WLNK (1%)
    uint256 public constant VOTING_DELAY = 1 days; // 投票延迟1天
    uint256 public constant VOTING_PERIOD = 7 days; // 投票期7天
    uint256 public constant QUORUM_PERCENTAGE = 4; // 法定人数4%

    // ========== 可治理的参数 ==========
    struct GovernanceParameters {
        uint256 treasurySpendingLimit; // 国库单次支出限额
        uint256 marketingBudgetLimit; // 市场预算限额
        uint256 emergencyReleaseLimit; // 紧急释放限额
    }

    GovernanceParameters public currentParameters;

    // ========== 合约引用 ==========
    address public wlnkToken;
    address public vestingManager;
    address public timelockAddress;

    // ========== 统计数据 ==========
    uint256 public totalProposalsCreated;
    uint256 public totalVotesCast;
    mapping(uint256 => uint256) public proposalToTotalVotes;

    // ========== 事件 ==========
    event ProposalCreatedWithDetails(
        uint256 indexed proposalId,
        address indexed proposer,
        string description,
        uint256 startBlock,
        uint256 endBlock
    );

    event ParametersUpdated(
        string parameterName,
        uint256 oldValue,
        uint256 newValue,
        uint256 timestamp
    );

    event VoteCastWithWeight(
        address indexed voter,
        uint256 indexed proposalId,
        uint8 support,
        uint256 weight,
        string reason
    );

    event EmergencyAction(
        string action,
        address indexed executor,
        uint256 timestamp
    );

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    /**
     * @dev 初始化合约
     */
    function initialize(
        address _wlnkToken,
        address _vestingManager,
        address _timelock
    ) public initializer {
        require(_wlnkToken != address(0), "Invalid WLNK token");
        require(_vestingManager != address(0), "Invalid VestingManager");
        require(_timelock != address(0), "Invalid Timelock");

        __Governor_init("WLNK Governance DAO");
        __GovernorSettings_init(
            uint48(VOTING_DELAY),
            uint32(VOTING_PERIOD),
            PROPOSAL_THRESHOLD
        );
        __GovernorCountingSimple_init();
        __GovernorVotes_init(IVotes(_wlnkToken));
        __GovernorTimelockControl_init(
            TimelockControllerUpgradeable(payable(_timelock))
        );
        __Ownable_init(msg.sender);
        __UUPSUpgradeable_init();

        wlnkToken = _wlnkToken;
        vestingManager = _vestingManager;
        timelockAddress = _timelock;

        // 初始化默认参数
        currentParameters = GovernanceParameters({
            treasurySpendingLimit: 10_000_000 * 10 ** 18, // 1000万WLNK
            marketingBudgetLimit: 5_000_000 * 10 ** 18, // 500万WLNK
            emergencyReleaseLimit: 1_000_000 * 10 ** 18 // 100万WLNK
        });
    }

    // ========== 提案管理 ==========

    /**
     * @dev 创建治理提案
     */
    function propose(
        address[] memory targets,
        uint256[] memory values,
        bytes[] memory calldatas,
        string memory description
    ) public override(GovernorUpgradeable) returns (uint256) {
        uint256 proposalId = super.propose(
            targets,
            values,
            calldatas,
            description
        );

        totalProposalsCreated++;

        emit ProposalCreatedWithDetails(
            proposalId,
            _msgSender(),
            description,
            proposalSnapshot(proposalId),
            proposalDeadline(proposalId)
        );

        return proposalId;
    }

    /**
     * @dev 创建参数调整提案
     */
    function proposeParameterChange(
        string memory parameterName,
        uint256 newValue,
        string memory description
    ) external returns (uint256) {
        bytes memory calldata_ = abi.encodeWithSignature(
            "updateParameter(string,uint256)",
            parameterName,
            newValue
        );

        address[] memory targets = new address[](1);
        uint256[] memory values = new uint256[](1);
        bytes[] memory calldatas = new bytes[](1);

        targets[0] = address(this);
        values[0] = 0;
        calldatas[0] = calldata_;

        return propose(targets, values, calldatas, description);
    }

    /**
     * @dev 投票
     */
    function castVote(
        uint256 proposalId,
        uint8 support
    ) public override returns (uint256) {
        uint256 weight = super.castVote(proposalId, support);

        totalVotesCast++;
        proposalToTotalVotes[proposalId] += weight;

        emit VoteCastWithWeight(_msgSender(), proposalId, support, weight, "");

        return weight;
    }

    /**
     * @dev 带理由投票
     */
    function castVoteWithReason(
        uint256 proposalId,
        uint8 support,
        string calldata reason
    ) public override returns (uint256) {
        uint256 weight = super.castVoteWithReason(proposalId, support, reason);

        totalVotesCast++;
        proposalToTotalVotes[proposalId] += weight;

        emit VoteCastWithWeight(
            _msgSender(),
            proposalId,
            support,
            weight,
            reason
        );

        return weight;
    }

    // ========== 参数管理 ==========

    /**
     * @dev 更新治理参数（只能通过提案执行）
     */
    function updateParameter(
        string memory parameterName,
        uint256 newValue
    ) external onlyGovernance {
        bytes32 paramHash = keccak256(abi.encodePacked(parameterName));
        uint256 oldValue;

        if (paramHash == keccak256("treasurySpendingLimit")) {
            require(
                newValue >= 1_000_000 * 10 ** 18 &&
                    newValue <= 50_000_000 * 10 ** 18,
                "Invalid limit"
            );
            oldValue = currentParameters.treasurySpendingLimit;
            currentParameters.treasurySpendingLimit = newValue;
        } else if (paramHash == keccak256("marketingBudgetLimit")) {
            require(
                newValue >= 500_000 * 10 ** 18 &&
                    newValue <= 20_000_000 * 10 ** 18,
                "Invalid limit"
            );
            oldValue = currentParameters.marketingBudgetLimit;
            currentParameters.marketingBudgetLimit = newValue;
        } else if (paramHash == keccak256("emergencyReleaseLimit")) {
            require(
                newValue >= 100_000 * 10 ** 18 &&
                    newValue <= 5_000_000 * 10 ** 18,
                "Invalid limit"
            );
            oldValue = currentParameters.emergencyReleaseLimit;
            currentParameters.emergencyReleaseLimit = newValue;
        } else {
            revert("Invalid parameter");
        }

        emit ParametersUpdated(
            parameterName,
            oldValue,
            newValue,
            block.timestamp
        );
    }

    // ========== 归属管理（通过提案执行）==========

    /**
     * @dev 批量释放归属代币
     */
    function batchReleaseVesting(
        address[] calldata beneficiaryAddresses
    ) external onlyGovernance {
        require(beneficiaryAddresses.length > 0, "Empty array");
        require(beneficiaryAddresses.length <= 50, "Too many addresses");

        (bool success, ) = vestingManager.call(
            abi.encodeWithSignature(
                "batchRelease(address[])",
                beneficiaryAddresses
            )
        );
        require(success, "Batch release failed");

        emit EmergencyAction("BATCH_RELEASE", _msgSender(), block.timestamp);
    }

    /**
     * @dev 紧急释放归属代币
     */
    function emergencyReleaseVesting(
        address beneficiary,
        uint256 amount,
        string calldata reason
    ) external onlyGovernance {
        require(beneficiary != address(0), "Invalid beneficiary");
        require(amount > 0, "Invalid amount");
        require(
            amount <= currentParameters.emergencyReleaseLimit,
            "Exceeds emergency limit"
        );

        (bool success, ) = vestingManager.call(
            abi.encodeWithSignature(
                "emergencyRelease(address,uint256,string)",
                beneficiary,
                amount,
                reason
            )
        );
        require(success, "Emergency release failed");

        emit EmergencyAction("EMERGENCY_RELEASE", beneficiary, block.timestamp);
    }

    /**
     * @dev 更新归属开始时间
     */
    function updateVestingStartTime(
        uint256 newStartTime
    ) external onlyGovernance {
        (bool success, ) = vestingManager.call(
            abi.encodeWithSignature(
                "updateVestingStartTime(uint256)",
                newStartTime
            )
        );
        require(success, "Update vesting time failed");

        emit EmergencyAction(
            "UPDATE_VESTING_TIME",
            _msgSender(),
            block.timestamp
        );
    }

    /**
     * @dev 更新VestingManager地址
     */
    function updateVestingManagerAddress(
        address newManager
    ) external onlyGovernance {
        require(newManager != address(0), "Invalid address");

        (bool success, ) = wlnkToken.call(
            abi.encodeWithSignature("updateVestingManager(address)", newManager)
        );
        require(success, "Update manager failed");

        vestingManager = newManager;
        emit EmergencyAction(
            "UPDATE_VESTING_MANAGER",
            newManager,
            block.timestamp
        );
    }

    // ========== 查询函数 ==========

    /**
     * @dev 获取当前治理参数
     */
    function getCurrentParameters()
        external
        view
        returns (GovernanceParameters memory)
    {
        return currentParameters;
    }

    /**
     * @dev 获取提案详细信息
     */
    function getProposalInfo(
        uint256 proposalId
    )
        external
        view
        returns (
            uint256 startBlock,
            uint256 endBlock,
            uint256 forVotes,
            uint256 againstVotes,
            uint256 abstainVotes,
            bool executed,
            bool canceled
        )
    {
        startBlock = proposalSnapshot(proposalId);
        endBlock = proposalDeadline(proposalId);
        (againstVotes, forVotes, abstainVotes) = proposalVotes(proposalId);

        IGovernor.ProposalState currentState = state(proposalId);
        executed = currentState == IGovernor.ProposalState.Executed;
        canceled = currentState == IGovernor.ProposalState.Canceled;
    }

    /**
     * @dev 获取用户投票权
     */
    function getUserVotingPower(address user) external view returns (uint256) {
        return getVotes(user, block.number - 1);
    }

    /**
     * @dev 获取提案状态文本
     */
    function getProposalStateText(
        uint256 proposalId
    ) external view returns (string memory) {
        IGovernor.ProposalState currentState = state(proposalId);

        if (currentState == IGovernor.ProposalState.Pending) return "Pending";
        if (currentState == IGovernor.ProposalState.Active) return "Active";
        if (currentState == IGovernor.ProposalState.Canceled) return "Canceled";
        if (currentState == IGovernor.ProposalState.Defeated) return "Defeated";
        if (currentState == IGovernor.ProposalState.Succeeded)
            return "Succeeded";
        if (currentState == IGovernor.ProposalState.Queued) return "Queued";
        if (currentState == IGovernor.ProposalState.Expired) return "Expired";
        if (currentState == IGovernor.ProposalState.Executed) return "Executed";

        return "Unknown";
    }

    /**
     * @dev 获取治理统计
     */
    function getGovernanceStats()
        external
        view
        returns (
            uint256 totalProposals,
            uint256 totalVotes,
            uint256 currentQuorum,
            uint256 proposalThresholdAmount
        )
    {
        return (
            totalProposalsCreated,
            totalVotesCast,
            quorum(block.number - 1),
            proposalThreshold()
        );
    }

    // ========== 重写必要的函数 ==========

    function votingDelay()
        public
        view
        override(GovernorUpgradeable, GovernorSettingsUpgradeable)
        returns (uint256)
    {
        return super.votingDelay();
    }

    function votingPeriod()
        public
        view
        override(GovernorUpgradeable, GovernorSettingsUpgradeable)
        returns (uint256)
    {
        return super.votingPeriod();
    }

    function proposalThreshold()
        public
        view
        override(GovernorUpgradeable, GovernorSettingsUpgradeable)
        returns (uint256)
    {
        return super.proposalThreshold();
    }

    function quorum(
        uint256 blockNumber
    ) public view override returns (uint256) {
        return
            (token().getPastTotalSupply(blockNumber) * QUORUM_PERCENTAGE) / 100;
    }

    function state(
        uint256 proposalId
    )
        public
        view
        override(GovernorUpgradeable, GovernorTimelockControlUpgradeable)
        returns (IGovernor.ProposalState)
    {
        return super.state(proposalId);
    }

    function proposalNeedsQueuing(
        uint256 proposalId
    )
        public
        view
        override(GovernorUpgradeable, GovernorTimelockControlUpgradeable)
        returns (bool)
    {
        return super.proposalNeedsQueuing(proposalId);
    }

    function _queueOperations(
        uint256 proposalId,
        address[] memory targets,
        uint256[] memory values,
        bytes[] memory calldatas,
        bytes32 descriptionHash
    )
        internal
        override(GovernorUpgradeable, GovernorTimelockControlUpgradeable)
        returns (uint48)
    {
        return
            super._queueOperations(
                proposalId,
                targets,
                values,
                calldatas,
                descriptionHash
            );
    }

    function _executeOperations(
        uint256 proposalId,
        address[] memory targets,
        uint256[] memory values,
        bytes[] memory calldatas,
        bytes32 descriptionHash
    )
        internal
        override(GovernorUpgradeable, GovernorTimelockControlUpgradeable)
    {
        super._executeOperations(
            proposalId,
            targets,
            values,
            calldatas,
            descriptionHash
        );
    }

    function _cancel(
        address[] memory targets,
        uint256[] memory values,
        bytes[] memory calldatas,
        bytes32 descriptionHash
    )
        internal
        override(GovernorUpgradeable, GovernorTimelockControlUpgradeable)
        returns (uint256)
    {
        return super._cancel(targets, values, calldatas, descriptionHash);
    }

    function _executor()
        internal
        view
        override(GovernorUpgradeable, GovernorTimelockControlUpgradeable)
        returns (address)
    {
        return super._executor();
    }

    // ========== UUPS 升级授权 ==========

    function _authorizeUpgrade(
        address newImplementation
    ) internal override onlyGovernance {}
}
