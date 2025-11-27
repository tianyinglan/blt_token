// ============================================================
// 委托投票权脚本
// ============================================================

const { ethers } = require("hardhat");

async function delegateVoting() {
    console.log("🗳️  委托投票权...\n");

    const WLNK_TOKEN_ADDRESS = process.env.WLNK_TOKEN_ADDRESS || "0xeB57CA06C54B7D5044028144A2ddDEf93Ab3a548";
    const GOVERNANCE_DAO_ADDRESS = process.env.GOVERNANCE_DAO_ADDRESS || "0xD3384A7420001E416424FD23dADC1C6D5fE275dd";

    const [user] = await ethers.getSigners();
    const token = await ethers.getContractAt("WLNKToken", WLNK_TOKEN_ADDRESS);
    const governanceDAO = await ethers.getContractAt("WLNKGovernanceDAO", GOVERNANCE_DAO_ADDRESS);

    console.log("👤 用户信息:");
    console.log("  地址:", user.address);
    console.log("");

    // 检查锁仓状态
    const lockInfo = await token.getLockInfo(user.address);
    console.log("🔒 锁仓状态:");
    if (!lockInfo.isActive) {
        console.log("❌ 没有活跃的锁仓");
        console.log("请先锁仓代币");
        return;
    }

    console.log("✅ 已锁仓");
    console.log("  锁仓数量:", ethers.formatEther(lockInfo.amount), "WLNK");
    console.log("  投票权重:", ethers.formatEther(lockInfo.votingPower), "WLNK");
    console.log("");

    // 检查当前委托状态
    const currentDelegate = await token.delegates(user.address);
    console.log("🗳️  当前委托状态:");
    console.log("  当前委托给:", currentDelegate);
    console.log("  委托给自己:", currentDelegate === user.address ? "✅ 是" : "❌ 否");
    console.log("");

    if (currentDelegate === user.address) {
        console.log("✅ 投票权已经委托给自己");

        // 检查治理合约中的投票权
        const votingPower = await governanceDAO.getUserVotingPower(user.address);
        const threshold = await governanceDAO.proposalThreshold();

        console.log("📊 治理投票权:");
        console.log("  当前投票权:", ethers.formatEther(votingPower), "WLNK");
        console.log("  需要投票权:", ethers.formatEther(threshold), "WLNK");
        console.log("  可创建提案:", votingPower >= threshold ? "✅ 是" : "❌ 否");

        if (votingPower >= threshold) {
            console.log("\n🎉 投票权已生效！可以创建治理提案了！");
        } else {
            console.log("\n⚠️  投票权仍未生效，可能需要等待更多区块");
        }
        return;
    }

    // 委托投票权给自己
    console.log("🔄 委托投票权给自己...");

    try {
        const tx = await token.delegateVoting(user.address);
        console.log("⏳ 等待交易确认...");
        const receipt = await tx.wait();

        console.log("✅ 投票权委托成功!");
        console.log("  交易哈希:", receipt.hash);
        console.log("  委托给:", user.address);
        console.log("");

        // 等待一个区块并检查投票权
        console.log("⏳ 等待投票权生效...");
        await new Promise(resolve => setTimeout(resolve, 3000));

        const newVotingPower = await governanceDAO.getUserVotingPower(user.address);
        const threshold = await governanceDAO.proposalThreshold();

        console.log("📊 新的投票权状态:");
        console.log("  投票权:", ethers.formatEther(newVotingPower), "WLNK");
        console.log("  需要:", ethers.formatEther(threshold), "WLNK");
        console.log("  可创建提案:", newVotingPower >= threshold ? "✅ 是" : "❌ 否");

        if (newVotingPower >= threshold) {
            console.log("\n🎉 投票权已生效！");
            console.log("   现在可以创建治理提案了！");
            console.log("   运行: npx hardhat run scripts/governance/create-proposal.js --network amoy");
        } else {
            console.log("\n⚠️  投票权可能需要更多时间生效");
            console.log("   请稍后再试或运行检查脚本");
        }

    } catch (error) {
        console.error("❌ 委托投票权失败:", error.message);

        if (error.message.includes("No active lock")) {
            console.log("💡 提示: 没有活跃的锁仓，请先锁仓代币");
        } else if (error.message.includes("Invalid delegatee")) {
            console.log("💡 提示: 委托地址无效");
        }
    }

    console.log("✅ 委托操作完成!");
}

delegateVoting()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
