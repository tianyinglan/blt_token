// ============================================================
// 文件: scripts/governance/check-proposal-status.js - 检查提案状态
// ============================================================

const { ethers } = require("hardhat");

async function checkProposalStatus() {
    console.log("🔍 检查提案状态...\n");

    const GOVERNANCE_DAO_ADDRESS = process.env.GOVERNANCE_DAO_ADDRESS || "0xD3384A7420001E416424FD23dADC1C6D5fE275dd";
    const PROPOSAL_ID = process.env.PROPOSAL_ID || "46917735264759453208578360918184473462579046458898969712522435102629483608905";

    console.log("🏛️  治理合约地址:", GOVERNANCE_DAO_ADDRESS);
    console.log("📋 提案ID:", PROPOSAL_ID);

    const [signer] = await ethers.getSigners();
    const governanceDAO = await ethers.getContractAt("WLNKGovernanceDAO", GOVERNANCE_DAO_ADDRESS);

    try {
        // 获取当前区块号
        const currentBlock = await governanceDAO.runner.provider.getBlockNumber();
        console.log("📊 当前区块号:", currentBlock);
        console.log("");

        // 检查提案是否存在
        console.log("1️⃣ 检查提案是否存在...");
        let proposalInfo;
        try {
            proposalInfo = await governanceDAO.getProposalInfo(PROPOSAL_ID);
            console.log("✅ 提案存在");
        } catch (error) {
            console.log("❌ 提案不存在:", error.message);
            return;
        }

        // 获取提案状态
        console.log("2️⃣ 检查提案状态...");
        const state = await governanceDAO.getProposalStateText(PROPOSAL_ID);
        console.log("   状态:", state);

        // 显示提案详细信息
        console.log("3️⃣ 提案详细信息:");
        console.log("   开始区块:", proposalInfo.startBlock.toString());
        console.log("   结束区块:", proposalInfo.endBlock.toString());
        console.log("   赞成票:", ethers.formatEther(proposalInfo.forVotes), "WLNK");
        console.log("   反对票:", ethers.formatEther(proposalInfo.againstVotes), "WLNK");
        console.log("   弃权票:", ethers.formatEther(proposalInfo.abstainVotes), "WLNK");

        // 计算时间信息
        const blocksUntilStart = Number(proposalInfo.startBlock) - currentBlock;
        const blocksUntilEnd = Number(proposalInfo.endBlock) - currentBlock;

        console.log("");
        console.log("4️⃣ 时间分析:");
        console.log("   当前区块:", currentBlock);
        console.log("   开始区块:", proposalInfo.startBlock.toString());
        console.log("   结束区块:", proposalInfo.endBlock.toString());

        if (state === "Pending") {
            const hoursUntilStart = Math.floor(blocksUntilStart * 12 / 3600);
            const minutesUntilStart = Math.floor((blocksUntilStart * 12 % 3600) / 60);
            console.log("   距离投票开始:", blocksUntilStart, "个区块");
            console.log("   预计等待时间:", hoursUntilStart, "小时", minutesUntilStart, "分钟");
            console.log("");
            console.log("❌ 提案未激活，无法投票");
            console.log("💡 解决方案:");
            console.log("1. 等待投票期开始");
            console.log("2. 使用强制投票模式: FORCE_VOTE=true npx hardhat run scripts/governance/vote-on-proposal.js --network amoy");
        } else if (state === "Active") {
            const hoursUntilEnd = Math.floor(blocksUntilEnd * 12 / 3600);
            const minutesUntilEnd = Math.floor((blocksUntilEnd * 12 % 3600) / 60);
            console.log("   距离投票结束:", blocksUntilEnd, "个区块");
            console.log("   剩余投票时间:", hoursUntilEnd, "小时", minutesUntilEnd, "分钟");
            console.log("");
            console.log("✅ 提案已激活，可以投票");
            console.log("💡 投票命令:");
            console.log(`PROPOSAL_ID=${PROPOSAL_ID} npx hardhat run scripts/governance/vote-on-proposal.js --network amoy`);
        } else {
            console.log("   状态:", state);
            console.log("");
            if (state === "Succeeded" || state === "Defeated") {
                console.log("ℹ️  提案已完成，无法投票");
            } else if (state === "Executed") {
                console.log("ℹ️  提案已执行，无法投票");
            } else {
                console.log("ℹ️  提案状态:", state);
            }
        }

        // 检查投票权
        console.log("");
        console.log("5️⃣ 检查投票权:");
        const votingPower = await governanceDAO.getUserVotingPower(signer.address);
        console.log("   投票者地址:", signer.address);
        console.log("   投票权:", ethers.formatEther(votingPower), "WLNK");

        if (votingPower > 0n) {
            console.log("✅ 有投票权");
        } else {
            console.log("❌ 没有投票权");
            console.log("💡 请先锁仓 WLNK 代币获得投票权");
        }

    } catch (error) {
        console.error("❌ 检查失败:", error.message);
        process.exit(1);
    }
}

checkProposalStatus()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
