// ============================================================
// 锁仓代币获得投票权脚本
// ============================================================

const { ethers } = require("hardhat");

async function lockTokens() {
    console.log("🔒 锁仓 WLNK 代币获得投票权...\n");

    const WLNK_TOKEN_ADDRESS = process.env.WLNK_TOKEN_ADDRESS || "0xeB57CA06C54B7D5044028144A2ddDEf93Ab3a548";
    const GOVERNANCE_DAO_ADDRESS = process.env.GOVERNANCE_DAO_ADDRESS || "0xD3384A7420001E416424FD23dADC1C6D5fE275dd";

    const [user] = await ethers.getSigners();
    const token = await ethers.getContractAt("WLNKToken", WLNK_TOKEN_ADDRESS);
    const governanceDAO = await ethers.getContractAt("WLNKGovernanceDAO", GOVERNANCE_DAO_ADDRESS);

    console.log("👤 用户信息:");
    console.log("  地址:", user.address);
    console.log("");

    // 检查当前状态
    const balance = await token.balanceOf(user.address);
    const lockInfo = await token.getLockInfo(user.address);
    const votingPower = await governanceDAO.getUserVotingPower(user.address);
    const threshold = await governanceDAO.proposalThreshold();

    console.log("📊 当前状态:");
    console.log("  WLNK 余额:", ethers.formatEther(balance), "WLNK");
    console.log("  当前投票权:", ethers.formatEther(votingPower), "WLNK");
    console.log("  需要投票权:", ethers.formatEther(threshold), "WLNK");
    console.log("  锁仓状态:", lockInfo.isActive ? "已锁仓" : "未锁仓");
    console.log("");

    if (lockInfo.isActive) {
        console.log("❌ 您已经有活跃的锁仓");
        console.log("  锁仓数量:", ethers.formatEther(lockInfo.amount), "WLNK");
        console.log("  投票权重:", ethers.formatEther(lockInfo.votingPower), "WLNK");
        console.log("  解锁时间:", new Date(Number(lockInfo.unlockTime) * 1000).toLocaleString());
        console.log("");
        console.log("如需重新锁仓，请先解锁当前锁仓");
        return;
    }

    if (balance == 0) {
        console.log("❌ 余额不足，无法锁仓");
        console.log("请先获取 WLNK 代币");
        return;
    }

    // 获取锁仓参数
    const params = await governanceDAO.getCurrentParameters();
    const minLockDuration = Number(params.minLockDuration);
    const maxLockDuration = Number(params.maxLockDuration);

    console.log("⚙️  锁仓参数:");
    console.log("  最小锁仓期:", minLockDuration / (24 * 60 * 60), "天");
    console.log("  最大锁仓期:", maxLockDuration / (365 * 24 * 60 * 60), "年");
    console.log("");

    // 计算建议的锁仓参数
    const requiredAmount = threshold;
    const availableAmount = balance;

    let lockAmount, lockDuration;

    if (availableAmount >= requiredAmount) {
        // 有足够余额，建议锁仓 1 年获得 2x 权重
        lockAmount = requiredAmount;
        lockDuration = 365 * 24 * 60 * 60; // 1 年
    } else {
        // 余额不足，锁仓全部余额，选择最大时长获得最高权重
        lockAmount = availableAmount;
        lockDuration = maxLockDuration;
    }

    const expectedVotingPower = await token.calculateVotingPower(lockAmount, lockDuration);

    console.log("💡 建议锁仓参数:");
    console.log("  锁仓数量:", ethers.formatEther(lockAmount), "WLNK");
    console.log("  锁仓时长:", lockDuration / (365 * 24 * 60 * 60), "年");
    console.log("  预期投票权:", ethers.formatEther(expectedVotingPower), "WLNK");
    console.log("  权重倍数:", Number(expectedVotingPower) / Number(lockAmount), "x");
    console.log("");

    // 确认锁仓
    console.log("🔒 执行锁仓...");

    try {
        const tx = await token.lockTokens(lockAmount, lockDuration);
        console.log("⏳ 等待交易确认...");
        const receipt = await tx.wait();

        console.log("✅ 锁仓成功!");
        console.log("  交易哈希:", receipt.hash);
        console.log("  锁仓数量:", ethers.formatEther(lockAmount), "WLNK");
        console.log("  锁仓时长:", lockDuration / (365 * 24 * 60 * 60), "年");
        console.log("  投票权重:", ethers.formatEther(expectedVotingPower), "WLNK");
        console.log("  解锁时间:", new Date((Math.floor(Date.now() / 1000) + lockDuration) * 1000).toLocaleString());
        console.log("");

        // 验证新的投票权
        const newVotingPower = await governanceDAO.getUserVotingPower(user.address);
        console.log("🎉 新的投票权:", ethers.formatEther(newVotingPower), "WLNK");
        console.log("  可创建提案:", newVotingPower >= threshold ? "✅ 是" : "❌ 否");

        if (newVotingPower >= threshold) {
            console.log("");
            console.log("🚀 现在可以创建治理提案了!");
            console.log("   运行: npx hardhat run scripts/governance/create-proposal.js --network amoy");
        }

    } catch (error) {
        console.error("❌ 锁仓失败:", error.message);

        if (error.message.includes("Insufficient balance")) {
            console.log("💡 提示: 余额不足，请检查代币余额");
        } else if (error.message.includes("Invalid lock duration")) {
            console.log("💡 提示: 锁仓时长无效，请检查参数");
        } else if (error.message.includes("Already has active lock")) {
            console.log("💡 提示: 已有活跃锁仓，请先解锁");
        }
    }

    console.log("✅ 锁仓操作完成!");
}

lockTokens()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
