// ============================================================
// 文件: scripts/governance/simple-vote.js - 简化投票脚本
// ============================================================

const { ethers } = require("hardhat");

async function simpleVote() {
    console.log("🗳️  简化投票脚本...\n");

    const GOVERNANCE_DAO_ADDRESS = process.env.GOVERNANCE_DAO_ADDRESS || "0x5c18a527Fd15aC213Ef9855e98Adc5a7eF85D4c3";

    // 已知的提案ID（从之前的输出中获取）
    const KNOWN_PROPOSAL_IDS = [
        "33232247545359971640320178745096234061296695966180923636069822073322752497839", // 当前活跃提案
        "46917735264759453208578360918184473462579046458898969712522435102629483608905"  // 备用提案
    ];

    console.log("🏛️  治理合约地址:", GOVERNANCE_DAO_ADDRESS);
    console.log("📋 已知提案ID:", KNOWN_PROPOSAL_IDS[0]);
    console.log("");

    const [voter] = await ethers.getSigners();
    const governanceDAO = await ethers.getContractAt("WLNKGovernanceDAO", GOVERNANCE_DAO_ADDRESS);

    // 使用已知的提案ID
    const PROPOSAL_ID = KNOWN_PROPOSAL_IDS[0];

    try {
        // 查询提案信息
        console.log("📋 提案信息:");
        const proposalIdBigInt = BigInt(PROPOSAL_ID);
        const proposalInfo = await governanceDAO.getProposalInfo(proposalIdBigInt);
        const state = await governanceDAO.getProposalStateText(proposalIdBigInt);

        console.log("  提案 ID:", PROPOSAL_ID);
        console.log("  状态:", state);
        console.log("  开始区块:", proposalInfo.startBlock.toString());
        console.log("  结束区块:", proposalInfo.endBlock.toString());
        console.log("  赞成票:", ethers.formatEther(proposalInfo.forVotes), "WLNK");
        console.log("  反对票:", ethers.formatEther(proposalInfo.againstVotes), "WLNK");
        console.log("  弃权票:", ethers.formatEther(proposalInfo.abstainVotes), "WLNK");
        console.log("");

        // 检查提案状态
        if (state !== "Active") {
            console.log("ℹ️  提案状态:", state);
            if (state === "Pending") {
                console.log("⏰ 提案还在等待期，需要等待投票期开始");
                console.log("📅 开始区块:", proposalInfo.startBlock.toString());
                console.log("📅 结束区块:", proposalInfo.endBlock.toString());

                // 计算等待时间
                const currentBlock = await governanceDAO.runner.provider.getBlockNumber();
                const blocksUntilStart = Number(proposalInfo.startBlock) - currentBlock;
                const blocksUntilEnd = Number(proposalInfo.endBlock) - currentBlock;

                console.log("📊 当前区块:", currentBlock);
                console.log("⏳ 距离投票开始:", blocksUntilStart, "个区块");
                console.log("⏳ 距离投票结束:", blocksUntilEnd, "个区块");

                if (blocksUntilStart > 0) {
                    console.log("💡 请等待投票期开始后再运行此脚本");
                } else if (blocksUntilEnd > 0) {
                    console.log("✅ 投票期已开始，可以进行投票");
                } else {
                    console.log("❌ 投票期已结束");
                }
            } else if (state === "Succeeded") {
                console.log("✅ 提案已通过，可以执行");
            } else if (state === "Defeated") {
                console.log("❌ 提案已被否决");
            } else if (state === "Executed") {
                console.log("✅ 提案已执行");
            }
            return;
        }

        // 检查投票权
        const votingPower = await governanceDAO.getUserVotingPower(voter.address);
        console.log("💪 投票者信息:");
        console.log("  地址:", voter.address);
        console.log("  投票权:", ethers.formatEther(votingPower), "WLNK");
        console.log("");

        if (votingPower === 0n) {
            console.error("❌ 没有投票权");
            console.log("请先锁仓 WLNK 代币获得投票权");
            return;
        }

        // 投票选项
        console.log("投票选项:");
        console.log("  0 = 反对 (Against)");
        console.log("  1 = 赞成 (For)");
        console.log("  2 = 弃权 (Abstain)");
        console.log("");

        // 这里默认投赞成票
        const support = 1; // 赞成
        const reason = "我支持这个提案，因为它有利于生态发展";

        console.log("📝 投票选择: 赞成");
        console.log("理由:", reason);
        console.log("");

        const tx = await governanceDAO.castVoteWithReason(proposalIdBigInt, support, reason);

        console.log("⏳ 等待交易确认...");
        const receipt = await tx.wait();

        console.log("✅ 投票成功!");
        console.log("  交易哈希:", receipt.hash);
        console.log("  投票权重:", ethers.formatEther(votingPower), "WLNK");
        console.log("");

        // 查询更新后的投票情况
        const updatedInfo = await governanceDAO.getProposalInfo(proposalIdBigInt);
        console.log("📊 更新后的投票情况:");
        console.log("  赞成票:", ethers.formatEther(updatedInfo.forVotes), "WLNK");
        console.log("  反对票:", ethers.formatEther(updatedInfo.againstVotes), "WLNK");
        console.log("  弃权票:", ethers.formatEther(updatedInfo.abstainVotes), "WLNK");

        const totalVotes = updatedInfo.forVotes + updatedInfo.againstVotes + updatedInfo.abstainVotes;
        console.log("  总投票数:", ethers.formatEther(totalVotes), "WLNK");

    } catch (error) {
        console.error("❌ 操作失败:", error.message);
    }
}

simpleVote()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
