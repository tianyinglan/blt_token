// ============================================================
// 等待投票权生效脚本
// ============================================================

const { ethers } = require("hardhat");

async function waitForVotingPower() {
    console.log("⏳ 等待投票权生效...\n");

    const WLNK_TOKEN_ADDRESS = process.env.WLNK_TOKEN_ADDRESS || "0xeB57CA06C54B7D5044028144A2ddDEf93Ab3a548";
    const GOVERNANCE_DAO_ADDRESS = process.env.GOVERNANCE_DAO_ADDRESS || "0xD3384A7420001E416424FD23dADC1C6D5fE275dd";

    const [user] = await ethers.getSigners();
    const token = await ethers.getContractAt("WLNKToken", WLNK_TOKEN_ADDRESS);
    const governanceDAO = await ethers.getContractAt("WLNKGovernanceDAO", GOVERNANCE_DAO_ADDRESS);

    console.log("👤 用户信息:");
    console.log("  地址:", user.address);
    console.log("");

    // 检查当前区块
    const currentBlock = await ethers.provider.getBlockNumber();
    console.log("📊 当前状态:");
    console.log("  当前区块:", currentBlock);
    console.log("");

    // 检查锁仓信息
    const lockInfo = await token.getLockInfo(user.address);
    console.log("🔒 锁仓信息:");
    if (lockInfo.isActive) {
        console.log("  状态: 已锁仓 ✅");
        console.log("  锁仓数量:", ethers.formatEther(lockInfo.amount), "WLNK");
        console.log("  投票权重:", ethers.formatEther(lockInfo.votingPower), "WLNK");
        console.log("  解锁时间:", new Date(Number(lockInfo.unlockTime) * 1000).toLocaleString());
    } else {
        console.log("  状态: 未锁仓 ❌");
        return;
    }
    console.log("");

    // 等待几个区块并检查投票权
    console.log("⏳ 等待投票权生效...");

    for (let i = 1; i <= 5; i++) {
        console.log(`\n🔄 检查第 ${i} 次...`);

        // 等待一个区块
        await new Promise(resolve => setTimeout(resolve, 2000));

        // 检查当前区块
        const newBlock = await ethers.provider.getBlockNumber();
        console.log(`  当前区块: ${newBlock} (等待了 ${newBlock - currentBlock} 个区块)`);

        // 检查投票权
        const votingPower = await governanceDAO.getUserVotingPower(user.address);
        const threshold = await governanceDAO.proposalThreshold();

        console.log(`  投票权: ${ethers.formatEther(votingPower)} WLNK`);
        console.log(`  需要: ${ethers.formatEther(threshold)} WLNK`);
        console.log(`  可创建提案: ${votingPower >= threshold ? "✅ 是" : "❌ 否"}`);

        if (votingPower >= threshold) {
            console.log("\n🎉 投票权已生效！");
            console.log("   现在可以创建治理提案了！");
            console.log("   运行: npx hardhat run scripts/governance/create-proposal.js --network amoy");
            return;
        }
    }

    console.log("\n⚠️  投票权仍未生效，可能需要更多时间");
    console.log("   请稍后再试或检查合约状态");

    // 显示详细信息用于调试
    console.log("\n🔍 调试信息:");
    console.log("  锁仓投票权重:", ethers.formatEther(lockInfo.votingPower), "WLNK");
    console.log("  治理合约投票权:", ethers.formatEther(await governanceDAO.getUserVotingPower(user.address)), "WLNK");
    console.log("  直接查询投票权:", ethers.formatEther(await governanceDAO.getVotes(user.address, currentBlock)), "WLNK");
    console.log("  上一区块投票权:", ethers.formatEther(await governanceDAO.getVotes(user.address, currentBlock - 1)), "WLNK");
}

waitForVotingPower()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
