// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

// =============================================================================
// 4. 资金管理合约接口
// =============================================================================
interface ITreasuryManager {
    function processRedemption(address user, uint256 amount) external;

    function distributeRent(uint256 tokenId, uint256 totalRent) external;

    function distributeYieldRewards(uint256 totalYield) external;

    function getAccountBalance(address account) external view returns (uint256);
}
