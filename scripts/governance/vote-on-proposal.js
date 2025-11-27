// ============================================================
// 文件 2: scripts/vote-on-proposal.js - 投票
// ============================================================

const { ethers } = require("hardhat");

async function voteOnProposal() {
    console.log("🗳️  对提案进行投票...\n");

    const GOVERNANCE_DAO_ADDRESS = process.env.GOVERNANCE_DAO_ADDRESS || "0x5c18a527Fd15aC213Ef9855e98Adc5a7eF85D4c3";
    let PROPOSAL_ID = process.env.PROPOSAL_ID; // 从环境变量获取提案 ID

    console.log("🏛️  治理合约地址:", GOVERNANCE_DAO_ADDRESS);

    const [voter] = await ethers.getSigners();
    const governanceDAO = await ethers.getContractAt("WLNKGovernanceDAO", GOVERNANCE_DAO_ADDRESS);

    // 如果没有提供提案ID，尝试获取最新的提案
    if (!PROPOSAL_ID) {
        console.log("📋 未提供提案ID，尝试获取最新提案...");

        try {
            // 获取提案总数
            const proposalCount = await governanceDAO.totalProposalsCreated();
            console.log("📊 总提案数:", proposalCount.toString());

            if (proposalCount === 0n) {
                console.error("❌ 没有找到任何提案");
                console.log("请先创建提案，或手动指定提案ID");
                console.log("用法: PROPOSAL_ID=<提案ID> npx hardhat run scripts/governance/vote-on-proposal.js --network <network>");
                process.exit(1);
            }

            // 通过查询事件获取最新的提案ID
            console.log("🔍 查询最新提案ID...");

            try {
                // 获取当前区块号
                const currentBlock = await governanceDAO.runner.provider.getBlockNumber();
                console.log("📊 当前区块号:", currentBlock);

                // 限制查询范围以避免 Alchemy 免费计划限制
                // 从最近1000个区块开始查询
                const fromBlock = Math.max(0, currentBlock - 1000);
                const toBlock = currentBlock;

                console.log("🔍 查询区块范围:", fromBlock, "到", toBlock);

                // 查询 ProposalCreated 事件，限制区块范围
                const filter = governanceDAO.filters.ProposalCreated();
                const events = await governanceDAO.queryFilter(filter, fromBlock, toBlock);

                if (events.length === 0) {
                    console.log("⚠️  在最近1000个区块中未找到提案创建事件");
                    console.log("尝试扩大查询范围...");

                    // 如果没找到，尝试查询更大的范围
                    const expandedFromBlock = Math.max(0, currentBlock - 10000);
                    const expandedEvents = await governanceDAO.queryFilter(filter, expandedFromBlock, toBlock);

                    if (expandedEvents.length === 0) {
                        console.error("❌ 没有找到提案创建事件");
                        console.log("请手动指定提案ID");
                        console.log("用法: PROPOSAL_ID=<提案ID> npx hardhat run scripts/governance/vote-on-proposal.js --network <network>");
                        process.exit(1);
                    }

                    // 使用扩展查询的结果
                    const latestEvent = expandedEvents[expandedEvents.length - 1];
                    PROPOSAL_ID = latestEvent.args.proposalId;
                } else {
                    // 获取最新的提案ID
                    const latestEvent = events[events.length - 1];
                    PROPOSAL_ID = latestEvent.args.proposalId;
                }

                console.log("✅ 找到最新提案ID:", PROPOSAL_ID);
                console.log("");

            } catch (error) {
                if (error.message.includes("block range")) {
                    console.error("❌ 区块范围查询失败，可能是 Alchemy 免费计划限制");
                    console.log("💡 建议解决方案:");
                    console.log("1. 手动指定提案ID: PROPOSAL_ID=<提案ID> npx hardhat run scripts/governance/vote-on-proposal.js --network amoy");
                    console.log("2. 升级到 Alchemy 付费计划");
                    console.log("3. 使用其他 RPC 提供商");
                    console.log("");
                    console.log("可用的提案ID可以通过以下方式获取:");
                    console.log("- 查看创建提案时的输出");
                    console.log("- 在区块链浏览器中查看治理合约的 ProposalCreated 事件");
                    console.log("- 使用查询脚本: npx hardhat run scripts/governance/query-governance.js --network amoy");
                    process.exit(1);
                } else {
                    throw error;
                }
            }

        } catch (error) {
            console.error("❌ 获取提案信息失败:", error.message);
            console.log("请手动指定提案ID");
            console.log("用法: PROPOSAL_ID=<提案ID> npx hardhat run scripts/governance/vote-on-proposal.js --network <network>");
            process.exit(1);
        }
    }

    // 查询提案信息
    console.log("📋 提案信息:");
    let proposalInfo, state;

    try {
        const proposalIdBigInt = BigInt(PROPOSAL_ID);
        proposalInfo = await governanceDAO.getProposalInfo(proposalIdBigInt);
        state = await governanceDAO.getProposalStateText(proposalIdBigInt);
    } catch (error) {
        console.error("❌ 查询提案信息失败:", error.message);
        console.log("可能的原因:");
        console.log("1. 提案ID不存在");
        console.log("2. 治理合约地址错误");
        console.log("3. 网络连接问题");
        console.log("");
        console.log("请检查:");
        console.log("- 提案ID是否正确:", PROPOSAL_ID);
        console.log("- 治理合约地址是否正确:", GOVERNANCE_DAO_ADDRESS);
        console.log("- 网络连接是否正常");
        process.exit(1);
    }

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
        console.log("⚠️  提案状态检查:");
        console.log("  当前状态:", state);

        if (state === "Pending") {
            const currentBlock = await governanceDAO.runner.provider.getBlockNumber();
            const blocksUntilStart = Number(proposalInfo.startBlock) - currentBlock;
            const blocksUntilEnd = Number(proposalInfo.endBlock) - currentBlock;

            console.log("  开始区块:", proposalInfo.startBlock.toString());
            console.log("  结束区块:", proposalInfo.endBlock.toString());
            console.log("  当前区块:", currentBlock);
            console.log("  距离投票开始:", blocksUntilStart, "个区块");
            console.log("  距离投票结束:", blocksUntilEnd, "个区块");

            // 估算时间（假设每12秒一个区块）
            const secondsUntilStart = blocksUntilStart * 12;
            const hoursUntilStart = Math.floor(secondsUntilStart / 3600);
            const minutesUntilStart = Math.floor((secondsUntilStart % 3600) / 60);

            console.log("  预计等待时间:", hoursUntilStart, "小时", minutesUntilStart, "分钟");
            console.log("");

            // 检查是否有强制投票选项
            const FORCE_VOTE = process.env.FORCE_VOTE === "true";
            if (FORCE_VOTE) {
                console.log("🔧 检测到 FORCE_VOTE=true，将尝试强制投票...");
                console.log("⚠️  警告: 这可能会失败，因为提案尚未激活");
            } else {
                console.log("💡 解决方案:");
                console.log("1. 等待投票期开始后再运行此脚本");
                console.log("2. 使用简化脚本查看状态: npx hardhat run scripts/governance/simple-vote.js --network amoy");
                console.log("3. 强制投票（测试用）: FORCE_VOTE=true npx hardhat run scripts/governance/vote-on-proposal.js --network amoy");
                console.log("");
                process.exit(1);
            }
        } else {
            console.error("❌ 提案未激活，无法投票");
            console.log("当前状态:", state);
            process.exit(1);
        }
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
        process.exit(1);
    }

    // 投票选项
    console.log("投票选项:");
    console.log("  0 = 反对 (Against)");
    console.log("  1 = 赞成 (For)");
    console.log("  2 = 弃权 (Abstain)");
    console.log("");

    // 这里默认投赞成票，实际使用时可以改为交互式选择
    const support = 1; // 赞成
    const reason = "我支持这个提案，因为它有利于生态发展";

    console.log("📝 投票选择: 赞成");
    console.log("理由:", reason);
    console.log("");

    try {
        // 确保提案ID是BigInt格式
        const proposalIdBigInt = BigInt(PROPOSAL_ID);
        console.log("🔍 使用提案ID:", proposalIdBigInt.toString());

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

        console.log("");
        console.log("  总投票数:", ethers.formatEther(totalVotes), "WLNK");

    } catch (error) {
        console.error("❌ 投票失败:", error.message);
        process.exit(1);
    }
}

voteOnProposal()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
