// ============================================================
// 文件: scripts/governance/monitor-proposal.js - 监控提案状态
// ============================================================

const { ethers } = require("hardhat");

async function monitorProposal() {
    console.log("📊 监控提案状态...\n");

    const GOVERNANCE_DAO_ADDRESS = process.env.GOVERNANCE_DAO_ADDRESS || "0xD3384A7420001E416424FD23dADC1C6D5fE275dd";
    const PROPOSAL_ID = process.env.PROPOSAL_ID || process.argv[2];

    if (!PROPOSAL_ID) {
        console.error("❌ 请设置 PROPOSAL_ID 环境变量或提供提案ID参数");
        console.log("用法: npx hardhat run scripts/governance/monitor-proposal.js --network <network> [PROPOSAL_ID]");
        process.exit(1);
    }

    console.log("🏛️  治理合约地址:", GOVERNANCE_DAO_ADDRESS);
    console.log("📋 提案ID:", PROPOSAL_ID);
    console.log("");

    const [signer] = await ethers.getSigners();
    const governanceDAO = await ethers.getContractAt("WLNKGovernanceDAO", GOVERNANCE_DAO_ADDRESS);

    try {
        // 获取当前区块号
        const currentBlock = await ethers.provider.getBlockNumber();
        console.log("🔢 当前区块号:", currentBlock);

        // 查询提案信息
        const proposalInfo = await governanceDAO.getProposalInfo(PROPOSAL_ID);
        const state = await governanceDAO.getProposalStateText(PROPOSAL_ID);

        console.log("📋 提案信息:");
        console.log("  状态:", state);
        console.log("  开始区块:", proposalInfo.startBlock.toString());
        console.log("  结束区块:", proposalInfo.endBlock.toString());
        console.log("  赞成票:", ethers.formatEther(proposalInfo.forVotes), "WLNK");
        console.log("  反对票:", ethers.formatEther(proposalInfo.againstVotes), "WLNK");
        console.log("  弃权票:", ethers.formatEther(proposalInfo.abstainVotes), "WLNK");
        console.log("");

        // 计算剩余时间
        const blocksUntilStart = Number(proposalInfo.startBlock) - currentBlock;
        const blocksUntilEnd = Number(proposalInfo.endBlock) - currentBlock;

        console.log("⏰ 时间信息:");
        if (blocksUntilStart > 0) {
            console.log("  距离投票开始:", blocksUntilStart, "个区块");
            console.log("  预计时间:", Math.ceil(blocksUntilStart / 2), "秒后 (假设2秒/区块)");
        } else if (blocksUntilEnd > 0) {
            console.log("  距离投票结束:", blocksUntilEnd, "个区块");
            console.log("  预计时间:", Math.ceil(blocksUntilEnd / 2), "秒后 (假设2秒/区块)");
        } else {
            console.log("  投票期已结束");
        }
        console.log("");

        // 检查投票权
        const votingPower = await governanceDAO.getUserVotingPower(signer.address);
        console.log("💪 投票者信息:");
        console.log("  地址:", signer.address);
        console.log("  投票权:", ethers.formatEther(votingPower), "WLNK");
        console.log("");

        // 检查是否已投票
        console.log("🗳️  投票状态:");
        console.log("  已投票: 无法查询 (功能暂不可用)");
        console.log("");

        // 计算总投票数
        const totalVotes = Number(proposalInfo.forVotes) + Number(proposalInfo.againstVotes) + Number(proposalInfo.abstainVotes);

        console.log("📊 投票统计:");
        console.log("  当前总投票:", ethers.formatEther(totalVotes), "WLNK");
        console.log("");

        // 提供下一步建议
        console.log("💡 建议:");
        if (state === "Pending") {
            console.log("  - 等待投票期开始 (1天延迟期)");
            console.log("  - 可以运行: npx hardhat run scripts/governance/monitor-proposal.js --network amoy");
        } else if (state === "Active") {
            console.log("  - 可以投票: npx hardhat run scripts/governance/vote-on-proposal.js --network amoy");
        } else if (state === "Succeeded") {
            console.log("  - 可以执行提案: npx hardhat run scripts/governance/execute-proposal.js --network amoy");
        } else if (state === "Defeated") {
            console.log("  - 提案被否决，无法执行");
        } else {
            console.log("  - 当前状态:", state);
        }

    } catch (error) {
        console.error("❌ 查询提案信息失败:", error.message);
        process.exit(1);
    }
}

monitorProposal()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
