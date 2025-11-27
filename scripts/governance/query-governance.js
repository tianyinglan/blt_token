// ============================================================
// 文件 4: scripts/query-governance.js - 查询治理信息
// ============================================================

const { ethers } = require("hardhat");

async function queryGovernance() {
    console.log("🔍 查询治理信息...\n");

    const GOVERNANCE_DAO_ADDRESS = process.env.GOVERNANCE_DAO_ADDRESS;

    if (!GOVERNANCE_DAO_ADDRESS) {
        console.error("❌ 请设置 GOVERNANCE_DAO_ADDRESS");
        process.exit(1);
    }

    const governanceDAO = await ethers.getContractAt("WLNKGovernanceDAO", GOVERNANCE_DAO_ADDRESS);

    // 基本信息
    console.log("📊 基本配置:");
    const stats = await governanceDAO.getGovernanceStats();
    console.log("  总提案数:", stats.totalProposals.toString());
    console.log("  总投票数:", stats.totalVotes.toString());
    console.log("  当前法定人数:", ethers.formatEther(stats.currentQuorum), "WLNK");
    console.log("  提案阈值:", ethers.formatEther(stats.proposalThresholdAmount), "WLNK");
    console.log("");

    // 治理参数
    console.log("⚙️  治理参数:");
    const params = await governanceDAO.getCurrentParameters();

    console.log("\n  锁仓参数:");
    console.log("    最小锁仓时间:", params.minLockDuration.toString() / (24 * 60 * 60), "天");
    console.log("    最大锁仓时间:", params.maxLockDuration.toString() / (365 * 24 * 60 * 60), "年");
    console.log("    提前解锁罚金:", params.earlyUnlockPenalty.toString() / 100, "%");

    console.log("\n  归属参数:");
    console.log("    团队锁仓期:", params.teamCliffDuration.toString() / (365 * 24 * 60 * 60), "年");
    console.log("    团队归属期:", params.teamVestingDuration.toString() / (365 * 24 * 60 * 60), "年");
    console.log("    投资者最短锁仓:", params.investorMinCliff.toString() / (30 * 24 * 60 * 60), "月");
    console.log("    投资者最长锁仓:", params.investorMaxCliff.toString() / (30 * 24 * 60 * 60), "月");
    console.log("    投资者归属期:", params.investorVestingDuration.toString() / (365 * 24 * 60 * 60), "年");

    console.log("\n  国库参数:");
    console.log("    单次支出限额:", ethers.formatEther(params.treasurySpendingLimit), "WLNK");
    console.log("    市场预算限额:", ethers.formatEther(params.marketingBudgetLimit), "WLNK");

    console.log("\n  投票权重参数:");
    console.log("    最小倍数:", params.minVotingPowerMultiplier.toString() / 10000, "x");
    console.log("    最大倍数:", params.maxVotingPowerMultiplier.toString() / 10000, "x");
    console.log("");

    // 用户信息（如果提供地址）
    const userAddress = process.argv[2];
    if (userAddress) {
        console.log("👤 用户信息:");
        console.log("  地址:", userAddress);

        const votingPower = await governanceDAO.getUserVotingPower(userAddress);
        console.log("  投票权:", ethers.formatEther(votingPower), "WLNK");

        const canPropose = votingPower >= await governanceDAO.proposalThreshold();
        console.log("  可创建提案:", canPropose ? "✅ 是" : "❌ 否");
        console.log("");
    }

    console.log("✅ 查询完成!");
}

queryGovernance()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });