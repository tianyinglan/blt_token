// ============================================================
// 文件: scripts/governance/debug-vote.js - 调试投票问题
// ============================================================

const { ethers } = require("hardhat");

async function debugVote() {
    console.log("🔍 调试投票问题...\n");

    const GOVERNANCE_DAO_ADDRESS = process.env.GOVERNANCE_DAO_ADDRESS || "0xD3384A7420001E416424FD23dADC1C6D5fE275dd";
    const PROPOSAL_ID = process.env.PROPOSAL_ID || "46917735264759453208578360918184473462579046458898969712522435102629483608905";

    console.log("🏛️  治理合约地址:", GOVERNANCE_DAO_ADDRESS);
    console.log("📋 提案ID:", PROPOSAL_ID);

    const [signer] = await ethers.getSigners();
    const governanceDAO = await ethers.getContractAt("WLNKGovernanceDAO", GOVERNANCE_DAO_ADDRESS);

    try {
        // 1. 检查提案ID格式
        console.log("\n1️⃣ 检查提案ID格式:");
        const proposalIdBigInt = BigInt(PROPOSAL_ID);
        console.log("   原始ID:", PROPOSAL_ID);
        console.log("   BigInt ID:", proposalIdBigInt.toString());
        console.log("   ID长度:", PROPOSAL_ID.length, "字符");

        // 2. 检查提案是否存在
        console.log("\n2️⃣ 检查提案是否存在:");
        try {
            const proposalInfo = await governanceDAO.getProposalInfo(proposalIdBigInt);
            console.log("   ✅ 提案存在");
            console.log("   开始区块:", proposalInfo.startBlock.toString());
            console.log("   结束区块:", proposalInfo.endBlock.toString());
        } catch (error) {
            console.log("   ❌ 提案不存在:", error.message);
            return;
        }

        // 3. 检查提案状态
        console.log("\n3️⃣ 检查提案状态:");
        try {
            const state = await governanceDAO.getProposalStateText(proposalIdBigInt);
            console.log("   状态:", state);
        } catch (error) {
            console.log("   ❌ 获取状态失败:", error.message);
        }

        // 4. 检查投票权
        console.log("\n4️⃣ 检查投票权:");
        const votingPower = await governanceDAO.getUserVotingPower(signer.address);
        console.log("   投票者地址:", signer.address);
        console.log("   投票权:", ethers.formatEther(votingPower), "WLNK");

        // 5. 检查合约方法是否存在
        console.log("\n5️⃣ 检查合约方法:");
        try {
            const hasMethod = await governanceDAO.hasFunction("castVoteWithReason");
            console.log("   castVoteWithReason方法存在:", hasMethod);
        } catch (error) {
            console.log("   ❌ 检查方法失败:", error.message);
        }

        // 6. 尝试获取方法签名
        console.log("\n6️⃣ 检查方法签名:");
        try {
            const interface = governanceDAO.interface;
            const functionFragment = interface.getFunction("castVoteWithReason");
            console.log("   方法签名:", functionFragment.format());
            console.log("   输入参数:", functionFragment.inputs.map(input => `${input.type} ${input.name}`));
        } catch (error) {
            console.log("   ❌ 获取方法签名失败:", error.message);
        }

        // 7. 尝试模拟调用
        console.log("\n7️⃣ 模拟调用:");
        try {
            const support = 1;
            const reason = "测试投票";

            // 使用 callStatic 模拟调用
            const result = await governanceDAO.castVoteWithReason.staticCall(
                proposalIdBigInt,
                support,
                reason
            );
            console.log("   ✅ 模拟调用成功，返回:", result.toString());
        } catch (error) {
            console.log("   ❌ 模拟调用失败:", error.message);
            console.log("   错误详情:", error);
        }

        // 8. 检查提案阈值
        console.log("\n8️⃣ 检查提案阈值:");
        try {
            const threshold = await governanceDAO.proposalThreshold();
            console.log("   提案阈值:", ethers.formatEther(threshold), "WLNK");
        } catch (error) {
            console.log("   ❌ 获取阈值失败:", error.message);
        }

        // 9. 检查投票延迟和周期
        console.log("\n9️⃣ 检查投票参数:");
        try {
            const votingDelay = await governanceDAO.votingDelay();
            const votingPeriod = await governanceDAO.votingPeriod();
            console.log("   投票延迟:", votingDelay.toString(), "秒");
            console.log("   投票周期:", votingPeriod.toString(), "秒");
        } catch (error) {
            console.log("   ❌ 获取投票参数失败:", error.message);
        }

        // 10. 检查当前区块和提案时间
        console.log("\n🔟 检查时间参数:");
        try {
            const currentBlock = await governanceDAO.runner.provider.getBlockNumber();
            const proposalInfo = await governanceDAO.getProposalInfo(proposalIdBigInt);

            console.log("   当前区块:", currentBlock);
            console.log("   提案开始区块:", proposalInfo.startBlock.toString());
            console.log("   提案结束区块:", proposalInfo.endBlock.toString());

            const blocksUntilStart = Number(proposalInfo.startBlock) - currentBlock;
            const blocksUntilEnd = Number(proposalInfo.endBlock) - currentBlock;

            console.log("   距离开始:", blocksUntilStart, "个区块");
            console.log("   距离结束:", blocksUntilEnd, "个区块");

            if (blocksUntilStart > 0) {
                console.log("   ⚠️  提案尚未开始，这是投票失败的主要原因");
            }
        } catch (error) {
            console.log("   ❌ 检查时间参数失败:", error.message);
        }

    } catch (error) {
        console.error("❌ 调试失败:", error.message);
        console.error("完整错误:", error);
    }
}

debugVote()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });