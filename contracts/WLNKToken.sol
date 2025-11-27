// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Votes.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title WLNKToken
 * @dev WLNK治理代币合约 - 支持投票权重和完全自由交易
 * 总供应量: 100,000,000 WLNK
 *
 * 重要特性：
 * - 代币可以自由转账、买卖
 * - 没有转账限制或锁定期（归属期仅在VestingManager中管理）
 * - 一旦代币释放到用户钱包，用户拥有完全控制权
 * - 支持在DEX（如Uniswap）上交易
 * - 支持在CEX上市交易
 */
contract WLNKToken is ERC20, ERC20Votes, ERC20Permit, Ownable {
    uint256 public constant TOTAL_SUPPLY = 100_000_000 * 10 ** 18; // 100M tokens

    // 分配地址
    address public vestingManager;

    // 事件
    event VestingManagerUpdated(
        address indexed oldManager,
        address indexed newManager
    );

    /**
     * @dev 构造函数 - 铸造全部代币到归属管理器
     * @param _vestingManager 归属管理器合约地址
     */
    constructor(
        address _vestingManager
    )
        ERC20("Wealth Link Coin", "WLNK")
        ERC20Permit("Wealth Link Token")
        Ownable(msg.sender)
    {
        require(_vestingManager != address(0), "Invalid vesting manager");
        vestingManager = _vestingManager;

        // 铸造全部代币到归属管理器
        _mint(_vestingManager, TOTAL_SUPPLY);
    }

    /**
     * @dev 代币转账功能 - 完全开放，无任何限制
     * 用户可以：
     * - 自由转账给其他地址
     * - 在DEX上交易（Uniswap, Sushiswap等）
     * - 在CEX上交易（如果上市）
     * - 作为支付手段使用
     * - 添加到流动性池
     */
    function transfer(
        address to,
        uint256 amount
    ) public override returns (bool) {
        // 调用父合约的transfer，无任何额外限制
        return super.transfer(to, amount);
    }

    /**
     * @dev 授权转账功能 - 完全开放
     * 支持：
     * - DEX路由合约调用
     * - 智能合约集成
     * - DeFi协议使用
     */
    function transferFrom(
        address from,
        address to,
        uint256 amount
    ) public override returns (bool) {
        // 调用父合约的transferFrom，无任何额外限制
        return super.transferFrom(from, to, amount);
    }

    /**
     * @dev 批量转账功能 - 方便空投和批量发放
     * @param recipients 接收地址数组
     * @param amounts 对应的金额数组
     */
    function batchTransfer(
        address[] calldata recipients,
        uint256[] calldata amounts
    ) external returns (bool) {
        require(recipients.length == amounts.length, "Length mismatch");
        require(recipients.length > 0, "Empty arrays");
        require(recipients.length <= 200, "Too many recipients"); // 防止gas超限

        for (uint256 i = 0; i < recipients.length; i++) {
            require(recipients[i] != address(0), "Invalid recipient");
            require(amounts[i] > 0, "Invalid amount");
            _transfer(msg.sender, recipients[i], amounts[i]);
        }

        return true;
    }

    /**
     * @dev 更新VestingManager地址（紧急情况使用）
     * @param newManager 新的VestingManager地址
     */
    function updateVestingManager(address newManager) external onlyOwner {
        require(newManager != address(0), "Invalid address");
        address oldManager = vestingManager;
        vestingManager = newManager;
        emit VestingManagerUpdated(oldManager, newManager);
    }

    /**
     * @dev 覆盖_update函数以支持投票权重
     * 注意：这不会限制转账，只是更新投票权重
     */
    function _update(
        address from,
        address to,
        uint256 value
    ) internal override(ERC20, ERC20Votes) {
        super._update(from, to, value);
    }

    /**
     * @dev 覆盖nonces函数
     */
    function nonces(
        address owner
    ) public view override(ERC20Permit, Nonces) returns (uint256) {
        return super.nonces(owner);
    }

    /**
     * @dev 检查代币是否可以自由交易
     * @return 始终返回true，表示代币完全可以自由交易
     */
    function isTradeable() external pure returns (bool) {
        return true;
    }

    /**
     * @dev 获取代币的基本信息，方便集成
     */
    function getTokenInfo()
        external
        view
        returns (
            string memory tokenName,
            string memory tokenSymbol,
            uint8 tokenDecimals,
            uint256 tokenTotalSupply,
            bool tradeable
        )
    {
        return (
            name(),
            symbol(),
            decimals(),
            totalSupply(),
            true // 可交易
        );
    }
}
