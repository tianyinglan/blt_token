// ============================================================
// 检查投票权和代币余额脚本
// ============================================================

const { ethers } = require("hardhat");

async function checkVotingPower() {
    console.log("🔍 检查投票权和代币余额...\n");

    const WLNK_TOKEN_ADDRESS = process.env.WLNK_TOKEN_ADDRESS || "0xeB57CA06C54B7D5044028144A2ddDEf93Ab3a548";
    const GOVERNANCE_DAO_ADDRESS = process.env.GOVERNANCE_DAO_ADDRESS || "0xD3384A7420001E416424FD23dADC1C6D5fE275dd";

    const [user] = await ethers.getSigners();
    const token = await ethers.getContractAt("WLNKToken", WLNK_TOKEN_ADDRESS);
    const governanceDAO = await ethers.getContractAt("WLNKGovernanceDAO", GOVERNANCE_DAO_ADDRESS);

    console.log("👤 用户信息:");
    console.log("  地址:", user.address);
    console.log("");

    // 检查代币余额
    const balance = await token.balanceOf(user.address);
    console.log("💰 代币余额:");
    console.log("  WLNK 余额:", ethers.formatEther(balance), "WLNK");
    console.log("");

    // 检查锁仓信息
    const lockInfo = await token.getLockInfo(user.address);
    console.log("🔒 锁仓信息:");
    if (lockInfo.isActive) {
        console.log("  状态: 已锁仓 ✅");
        console.log("  锁仓数量:", ethers.formatEther(lockInfo.amount), "WLNK");
        console.log("  投票权重:", ethers.formatEther(lockInfo.votingPower), "WLNK");
        console.log("  解锁时间:", new Date(Number(lockInfo.unlockTime) * 1000).toLocaleString());
        console.log("  剩余时间:", Math.max(0, Number(lockInfo.unlockTime) - Math.floor(Date.now() / 1000)) / (24 * 60 * 60), "天");
    } else {
        console.log("  状态: 未锁仓 ❌");
        console.log("  锁仓数量: 0 WLNK");
        console.log("  投票权重: 0 WLNK");
    }
    console.log("");

    // 检查投票权
    const votingPower = await governanceDAO.getUserVotingPower(user.address);
    const threshold = await governanceDAO.proposalThreshold();
    console.log("🗳️  投票权信息:");
    console.log("  当前投票权:", ethers.formatEther(votingPower), "WLNK");
    console.log("  创建提案需要:", ethers.formatEther(threshold), "WLNK");
    console.log("  可创建提案:", votingPower >= threshold ? "✅ 是" : "❌ 否");
    console.log("");

    // 检查治理参数
    const params = await governanceDAO.getCurrentParameters();
    console.log("⚙️  锁仓参数:");
    console.log("  最小锁仓期:", Number(params.minLockDuration) / (24 * 60 * 60), "天");
    console.log("  最大锁仓期:", Number(params.maxLockDuration) / (365 * 24 * 60 * 60), "年");
    console.log("  提前解锁罚金:", Number(params.earlyUnlockPenalty) / 100, "%");
    console.log("");

    // 提供解决方案
    if (votingPower < threshold) {
        console.log("💡 解决方案:");

        if (balance == 0) {
            console.log("1️⃣  获取 WLNK 代币:");
            console.log("   - 从 DEX 购买 WLNK");
            console.log("   - 从其他用户转账");
            console.log("   - 如果是团队/投资者，检查归属计划");
            console.log("");
        }

        if (balance > 0) {
            console.log("2️⃣  锁仓代币获得投票权:");
            const minLockDuration = Number(params.minLockDuration);
            const maxLockDuration = Number(params.maxLockDuration);

            console.log("   最小锁仓期:", minLockDuration / (24 * 60 * 60), "天");
            console.log("   最大锁仓期:", maxLockDuration / (365 * 24 * 60 * 60), "年");
            console.log("");

            // 计算需要锁仓的数量
            const requiredAmount = threshold;
            const currentAmount = balance;

            if (currentAmount >= requiredAmount) {
                console.log("   ✅ 余额足够，可以锁仓");
                console.log("   建议锁仓数量:", ethers.formatEther(requiredAmount), "WLNK");
                console.log("   建议锁仓时长: 1年 (获得 2x 投票权重)");
                console.log("");
                console.log("   执行锁仓命令:");
                console.log(`   npx hardhat run scripts/governance/lock-tokens.js --network amoy`);
            } else {
                const shortfall = requiredAmount - currentAmount;
                console.log("   ❌ 余额不足");
                console.log("   当前余额:", ethers.formatEther(currentAmount), "WLNK");
                console.log("   需要余额:", ethers.formatEther(requiredAmount), "WLNK");
                console.log("   缺少:", ethers.formatEther(shortfall), "WLNK");
                console.log("");
                console.log("   请先获取更多 WLNK 代币");
            }
        }

        console.log("3️⃣  投票权重计算:");
        console.log("   - 锁仓 7天: 1x 权重");
        console.log("   - 锁仓 1年: 2x 权重");
        console.log("   - 锁仓 2年: 3x 权重");
        console.log("   - 锁仓 4年: 4x 权重");
        console.log("");
        console.log("   示例: 锁仓 50万 WLNK 1年 = 100万投票权 ✅");
    } else {
        console.log("🎉 恭喜! 您已经有足够的投票权创建提案");
        console.log("   可以运行: npx hardhat run scripts/governance/create-proposal.js --network amoy");
    }

    console.log("✅ 检查完成!");
}

checkVotingPower()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
