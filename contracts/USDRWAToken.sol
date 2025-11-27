// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts-upgradeable/token/ERC20/ERC20Upgradeable.sol";
import "@openzeppelin/contracts-upgradeable/token/ERC20/extensions/ERC20VotesUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/token/ERC721/ERC721Upgradeable.sol";
import "@openzeppelin/contracts-upgradeable/token/ERC721/extensions/ERC721URIStorageUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/AccessControlUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/utils/ReentrancyGuardUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/utils/PausableUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

// =============================================================================
// 接口定义
// =============================================================================
interface ITreasuryManager {
    function processRedemption(address user, uint256 usdrwaAmount) external;
}

// =============================================================================
// 1. USDRWA基础代币合约 - 核心投资和收益分配代币
// =============================================================================
contract USDRWAToken is
    Initializable,
    ERC20Upgradeable,
    OwnableUpgradeable,
    AccessControlUpgradeable,
    ReentrancyGuardUpgradeable,
    PausableUpgradeable
{
    using SafeERC20 for IERC20;
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    bytes32 public constant BURNER_ROLE = keccak256("BURNER_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    bytes32 public constant TOKEN_MANAGER_ROLE =
        keccak256("TOKEN_MANAGER_ROLE");

    // 常量配置
    uint256 public constant PRIVATE_ACCOUNT_SHARE = 100; // 1% = 100/10000 (platformPrivateAccount的USDRWA分配比例)
    uint256 public constant BASIS_POINTS = 10000;

    // 核心地址
    address public usdcPrivateAccount; // USDC接收账户
    address public platformPrivateAccount; // 平台私有多签账户
    address public platformPublicAccount; // 平台公用账户
    address public treasuryManager; // 资金管理合约

    // 统计数据
    uint256 public totalMinted;
    uint256 public totalBurned;
    uint256 public totalFeesCollected;

    // 用户投资记录
    mapping(address => uint256) public userInvestmentAmount;
    mapping(address => uint256) public userMintTimestamp;
    mapping(address => bool) public supportedTokens;
    address[] public supportedTokenList;

    event USDRWAMinted(
        address indexed user,
        address indexed token,
        uint256 usdcAmount,
        uint256 totalUsdrwaAmount,
        uint256 investorShare
    );
    event USDRWABurned(
        address indexed user,
        uint256 usdrwaAmount,
        uint256 usdcAmount
    );
    event TokenAdded(address indexed token, string symbol);
    event TokenRemoved(address indexed token);
    event AccountUpdated(
        string accountType,
        address oldAccount,
        address newAccount
    );

    function initialize(
        address _usdcToken,
        address _usdcPrivateAccount,
        address _platformPrivateAccount,
        address _platformPublicAccount
    ) public initializer {
        require(_usdcToken != address(0), "USDC is zero address");
        require(_usdcPrivateAccount != address(0), "USDC private account zero");
        require(
            _platformPrivateAccount != address(0),
            "Platform private account zero"
        );
        require(
            _platformPublicAccount != address(0),
            "Platform public account zero"
        );
        __ERC20_init("USD Real World Asset", "USDrwa");
        __Ownable_init(msg.sender);
        __AccessControl_init();
        __ReentrancyGuard_init();
        __Pausable_init();

        usdcPrivateAccount = _usdcPrivateAccount;
        platformPrivateAccount = _platformPrivateAccount;
        platformPublicAccount = _platformPublicAccount;
        supportedTokens[_usdcToken] = true;
        supportedTokenList.push(_usdcToken);

        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(MINTER_ROLE, msg.sender);
        _grantRole(BURNER_ROLE, msg.sender);
        _grantRole(PAUSER_ROLE, msg.sender);
        _grantRole(TOKEN_MANAGER_ROLE, msg.sender);
    }

    // 添加新函数管理支持的代币
    function addSupportedToken(address token) external onlyOwner {
        require(token != address(0), "Token is zero address");
        require(!supportedTokens[token], "Token already supported");

        supportedTokens[token] = true;
        supportedTokenList.push(token);

        string memory symbol = IERC20Metadata(token).symbol();
        emit TokenAdded(token, symbol);
    }

    /**
     * @dev 移除支持的代币（仅限 TOKEN_MANAGER_ROLE）
     */
    function removeSupportedToken(
        address token
    ) external onlyRole(TOKEN_MANAGER_ROLE) {
        require(supportedTokens[token], "Token not supported");

        supportedTokens[token] = false;

        // 从数组中移除
        for (uint256 i = 0; i < supportedTokenList.length; i++) {
            if (supportedTokenList[i] == token) {
                supportedTokenList[i] = supportedTokenList[
                    supportedTokenList.length - 1
                ];
                supportedTokenList.pop();
                break;
            }
        }

        emit TokenRemoved(token);
    }

    /**
     * @dev 获取所有支持的代币
     */
    function getSupportedTokens() external view returns (address[] memory) {
        return supportedTokenList;
    }

    /**
     * @dev 暂停合约（仅限PAUSER_ROLE）
     */
    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    /**
     * @dev 恢复合约（仅限PAUSER_ROLE）
     */
    function unpause() external onlyRole(PAUSER_ROLE) {
        _unpause();
    }

    /**
     * @dev 用户使用USDC铸造USDRWA代币
     * 新逻辑：所有USDC转给usdcPrivateAccount，铸造的USDRWA 1%给platformPrivateAccount，99%给投资人
     */
    function mintUSDRWA(
        uint256 tokenAmount,
        address tokenAddress // 新增参数
    ) external whenNotPaused nonReentrant {
        require(tokenAmount > 0, "Amount must be greater than 0");
        require(supportedTokens[tokenAddress], "Token not supported");
        IERC20 token = IERC20(tokenAddress);

        require(
            token.balanceOf(msg.sender) >= tokenAmount,
            "Insufficient token balance"
        );
        require(
            token.allowance(msg.sender, address(this)) >= tokenAmount,
            "Insufficient token allowance"
        );

        // 转账所有USDC到usdcPrivateAccount
        token.safeTransferFrom(msg.sender, usdcPrivateAccount, tokenAmount);

        // 1:1铸造USDRWA（基于USDC金额，转换精度从6位到18位）
        // 获取代币精度并转换
        // 获取代币精度并转换为 18 位精度的 USDRWA
        uint8 decimals = IERC20Metadata(tokenAddress).decimals();
        require(decimals <= 18, "Invalid token decimals");

        uint256 decimalDiff = 18 - decimals;
        uint256 totalUsdrwaAmount = tokenAmount * (10 ** decimalDiff);
        // 100% 给投资人
        uint256 investorShare = totalUsdrwaAmount;
        // 铸造USDRWA并分配
        _mint(msg.sender, investorShare); // 直接给投资人

        // 更新用户记录（记录总投资金额）
        userInvestmentAmount[msg.sender] += totalUsdrwaAmount;
        userMintTimestamp[msg.sender] = block.timestamp;

        // 更新统计
        totalMinted += totalUsdrwaAmount;
        totalFeesCollected += tokenAmount; // 现在所有USDC都算作费用

        emit USDRWAMinted(
            msg.sender,
            tokenAddress,
            tokenAmount,
            totalUsdrwaAmount,
            investorShare
        );
    }

    /**
     * @dev 销毁USDRWA代币换回USDC（需要资金管理合约授权）
     */
    function burnUSDRWA(
        uint256 usdrwaAmount
    ) external whenNotPaused nonReentrant {
        require(usdrwaAmount > 0, "Amount must be greater than 0");
        require(
            balanceOf(msg.sender) >= usdrwaAmount,
            "Insufficient USDRWA balance"
        );
        require(treasuryManager != address(0), "Treasury manager not set");

        // 销毁USDRWA
        _burn(msg.sender, usdrwaAmount);

        // 通知资金管理合约处理USDC赎回
        ITreasuryManager(treasuryManager).processRedemption(
            msg.sender,
            usdrwaAmount
        );

        // 更新统计
        totalBurned += usdrwaAmount;
        userInvestmentAmount[msg.sender] = userInvestmentAmount[msg.sender] >
            usdrwaAmount
            ? userInvestmentAmount[msg.sender] - usdrwaAmount
            : 0;

        emit USDRWABurned(msg.sender, usdrwaAmount, usdrwaAmount);
    }

    /**
     * @dev 铸造USDRWA（仅限授权合约）
     */
    function mint(
        address to,
        uint256 amount
    ) external whenNotPaused onlyRole(MINTER_ROLE) {
        _mint(to, amount);
    }

    /**
     * @dev 销毁USDRWA（仅限授权合约）
     */
    function burn(
        address from,
        uint256 amount
    ) external whenNotPaused onlyRole(BURNER_ROLE) {
        _burn(from, amount);
    }

    // 管理员函数
    function setTreasuryManager(
        address _treasuryManager
    ) external whenNotPaused onlyOwner {
        address oldManager = treasuryManager;
        treasuryManager = _treasuryManager;
        emit AccountUpdated("TreasuryManager", oldManager, _treasuryManager);
    }

    function setUsdcPrivateAccount(
        address _usdcPrivateAccount
    ) external whenNotPaused onlyOwner {
        require(_usdcPrivateAccount != address(0), "USDC private account zero");
        address oldAccount = usdcPrivateAccount;
        usdcPrivateAccount = _usdcPrivateAccount;
        emit AccountUpdated(
            "UsdcPrivateAccount",
            oldAccount,
            _usdcPrivateAccount
        );
    }

    function setPlatformAccounts(
        address _platformPrivateAccount,
        address _platformPublicAccount
    ) external whenNotPaused onlyOwner {
        require(
            _platformPrivateAccount != address(0),
            "Platform private account zero"
        );
        require(
            _platformPublicAccount != address(0),
            "Platform public account zero"
        );

        address oldPrivateAccount = platformPrivateAccount;
        address oldPublicAccount = platformPublicAccount;

        platformPrivateAccount = _platformPrivateAccount;
        platformPublicAccount = _platformPublicAccount;

        emit AccountUpdated(
            "PlatformPrivateAccount",
            oldPrivateAccount,
            _platformPrivateAccount
        );
        emit AccountUpdated(
            "PlatformPublicAccount",
            oldPublicAccount,
            _platformPublicAccount
        );
    }

    // 查询函数
    function getUserInvestmentInfo(
        address user
    )
        external
        view
        returns (
            uint256 investmentAmount,
            uint256 currentBalance,
            uint256 mintTimestamp
        )
    {
        return (
            userInvestmentAmount[user],
            balanceOf(user),
            userMintTimestamp[user]
        );
    }

    // 重写必要的函数
    function _update(
        address from,
        address to,
        uint256 value
    ) internal override whenNotPaused {
        super._update(from, to, value);
    }
}
