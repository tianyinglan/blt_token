// ============================================================
// 文件: scripts/governance/list-proposals.js - 列出所有提案
// ============================================================

const { ethers } = require("hardhat");

async function listProposals() {
    console.log("📋 列出所有提案...\n");

    const GOVERNANCE_DAO_ADDRESS = process.env.GOVERNANCE_DAO_ADDRESS || "0xD3384A7420001E416424FD23dADC1C6D5fE275dd";

    console.log("🏛️  治理合约地址:", GOVERNANCE_DAO_ADDRESS);

    const [signer] = await ethers.getSigners();
    const governanceDAO = await ethers.getContractAt("WLNKGovernanceDAO", GOVERNANCE_DAO_ADDRESS);

    try {
        // 获取提案总数
        const proposalCount = await governanceDAO.totalProposalsCreated();
        console.log("📊 总提案数:", proposalCount.toString());
        console.log("");

        if (proposalCount === 0n) {
            console.log("❌ 没有找到任何提案");
            return;
        }

        // 获取当前区块号
        const currentBlock = await governanceDAO.runner.provider.getBlockNumber();
        console.log("📊 当前区块号:", currentBlock);
        console.log("");

        // 查询所有提案创建事件
        console.log("🔍 查询提案创建事件...");

        // 限制查询范围以避免 Alchemy 免费计划限制
        // 从最近10个区块开始查询
        const fromBlock = Math.max(0, currentBlock - 10);
        const toBlock = currentBlock;

        const filter = governanceDAO.filters.ProposalCreated();
        const events = await governanceDAO.queryFilter(filter, fromBlock, toBlock);

        console.log("📋 找到", events.length, "个提案:");
        console.log("");

        for (let i = 0; i < events.length; i++) {
            const event = events[i];
            const proposalId = event.args.proposalId;

            console.log(`📄 提案 #${i + 1}:`);
            console.log("  提案ID:", proposalId);
            console.log("  创建者:", event.args.proposer);
            console.log("  创建区块:", event.blockNumber);

            try {
                // 获取提案详细信息
                const proposalInfo = await governanceDAO.getProposalInfo(proposalId);
                const state = await governanceDAO.getProposalStateText(proposalId);

                console.log("  状态:", state);
                console.log("  开始区块:", proposalInfo.startBlock.toString());
                console.log("  结束区块:", proposalInfo.endBlock.toString());
                console.log("  赞成票:", ethers.formatEther(proposalInfo.forVotes), "WLNK");
                console.log("  反对票:", ethers.formatEther(proposalInfo.againstVotes), "WLNK");
                console.log("  弃权票:", ethers.formatEther(proposalInfo.abstainVotes), "WLNK");

                // 计算时间信息
                const blocksUntilStart = Number(proposalInfo.startBlock) - currentBlock;
                const blocksUntilEnd = Number(proposalInfo.endBlock) - currentBlock;

                if (state === "Pending") {
                    const hoursUntilStart = Math.floor(blocksUntilStart * 12 / 3600);
                    const minutesUntilStart = Math.floor((blocksUntilStart * 12 % 3600) / 60);
                    console.log("  距离投票开始:", blocksUntilStart, "个区块 (约", hoursUntilStart, "小时", minutesUntilStart, "分钟)");
                } else if (state === "Active") {
                    const hoursUntilEnd = Math.floor(blocksUntilEnd * 12 / 3600);
                    const minutesUntilEnd = Math.floor((blocksUntilEnd * 12 % 3600) / 60);
                    console.log("  距离投票结束:", blocksUntilEnd, "个区块 (约", hoursUntilEnd, "小时", minutesUntilEnd, "分钟)");
                }

            } catch (error) {
                console.log("  ❌ 获取提案详情失败:", error.message);
            }

            console.log("");
        }

        // 检查是否有可投票的提案
        const activeProposals = [];
        for (const event of events) {
            try {
                const proposalId = event.args.proposalId;
                const state = await governanceDAO.getProposalStateText(proposalId);
                if (state === "Active") {
                    activeProposals.push(proposalId);
                }
            } catch (error) {
                // 忽略错误
            }
        }

        if (activeProposals.length > 0) {
            console.log("✅ 找到", activeProposals.length, "个可投票的提案:");
            activeProposals.forEach((proposalId, index) => {
                console.log(`  ${index + 1}. ${proposalId}`);
            });
            console.log("");
            console.log("💡 可以使用以下命令投票:");
            console.log(`PROPOSAL_ID=${activeProposals[0]} npx hardhat run scripts/governance/vote-on-proposal.js --network amoy`);
        } else {
            console.log("⚠️  当前没有可投票的提案（所有提案都在Pending状态）");
        }

    } catch (error) {
        console.error("❌ 查询提案失败:", error.message);
        process.exit(1);
    }
}

listProposals()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
