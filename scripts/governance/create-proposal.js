// ============================================================
// 文件 1: scripts/create-proposal.js - 创建提案
// ============================================================

const { ethers } = require("hardhat");

async function createProposal() {
    console.log("📝 创建治理提案...\n");

    const GOVERNANCE_DAO_ADDRESS = process.env.GOVERNANCE_DAO_ADDRESS || "0xD3384A7420001E416424FD23dADC1C6D5fE275dd";
    console.log("🏛️  治理合约地址:", GOVERNANCE_DAO_ADDRESS);

    const [proposer] = await ethers.getSigners();
    const governanceDAO = await ethers.getContractAt("WLNKGovernanceDAO", GOVERNANCE_DAO_ADDRESS);

    // 检查提案权限
    const votingPower = await governanceDAO.getUserVotingPower(proposer.address);
    const threshold = await governanceDAO.proposalThreshold();

    console.log("📊 提案者信息:");
    console.log("  地址:", proposer.address);
    console.log("  投票权:", ethers.formatEther(votingPower), "WLNK");
    console.log("  需要:", ethers.formatEther(threshold), "WLNK");
    console.log("");

    if (votingPower < threshold) {
        console.error("❌ 投票权不足，无法创建提案");
        console.log("请先锁仓更多 WLNK 代币获得投票权");
        process.exit(1);
    }

    // ========== 示例 1: 参数调整提案 ==========
    console.log("📋 示例 1: 创建参数调整提案");
    console.log("调整国库单次支出限额\n");

    try {
        const tx = await governanceDAO.proposeParameterChange(
            "treasurySpendingLimit",
            ethers.parseEther("15000000"), // 提高到 1500 万 WLNK
            "提案 #1: 提高国库单次支出限额到 1500 万 WLNK，以支持大型生态项目"
        );

        console.log("⏳ 等待交易确认...");
        const receipt = await tx.wait();

        // 从事件中获取提案 ID
        const event = receipt.logs.find(log => {
            try {
                return governanceDAO.interface.parseLog(log).name === "ProposalCreatedWithDetails";
            } catch {
                return false;
            }
        });

        if (event) {
            const parsed = governanceDAO.interface.parseLog(event);
            console.log("✅ 提案已创建!");
            console.log("  提案 ID:", parsed.args.proposalId.toString());
            console.log("  交易哈希:", receipt.hash);
            console.log("");
        }
    } catch (error) {
        console.error("❌ 创建提案失败:", error.message);
    }

    // ========== 示例 2: 国库转账提案 ==========
    console.log("📋 示例 2: 创建国库转账提案");
    console.log("从国库支付给生态合作伙伴\n");

    try {
        const recipientAddress = "0x1234567890123456789012345678901234567890"; // 替换为实际地址
        const amount = ethers.parseEther("1000000"); // 100 万 WLNK

        const tx = await governanceDAO.proposeTreasuryTransfer(
            recipientAddress,
            amount,
            "生态合作伙伴开发资金",
            "提案 #2: 向生态合作伙伴支付 100 万 WLNK 用于 DeFi 集成开发"
        );

        console.log("⏳ 等待交易确认...");
        const receipt = await tx.wait();

        console.log("✅ 提案已创建!");
        console.log("  交易哈希:", receipt.hash);
        console.log("");
    } catch (error) {
        console.error("❌ 创建提案失败:", error.message);
    }

    // ========== 示例 3: 自定义提案 ==========
    console.log("📋 示例 3: 创建自定义提案");
    console.log("铸造国库代币\n");

    try {
        const mintAmount = ethers.parseEther("5000000"); // 500 万 WLNK

        // 构建提案参数
        const targets = [GOVERNANCE_DAO_ADDRESS];
        const values = [0];
        const calldatas = [
            governanceDAO.interface.encodeFunctionData("mintTreasuryTokens", [mintAmount])
        ];
        const description = "提案 #3: 为国库铸造 500 万 WLNK，用于未来的生态建设";

        const tx = await governanceDAO.propose(targets, values, calldatas, description);

        console.log("⏳ 等待交易确认...");
        const receipt = await tx.wait();

        console.log("✅ 提案已创建!");
        console.log("  交易哈希:", receipt.hash);
        console.log("");
    } catch (error) {
        console.error("❌ 创建提案失败:", error.message);
    }

    console.log("✅ 提案创建完成!");
    console.log("\n后续步骤:");
    console.log("1. 等待 1 天投票延迟期");
    console.log("2. 在 7 天投票期内进行投票");
    console.log("3. 如果通过，等待 2 天 Timelock 延迟");
    console.log("4. 执行提案");
}

createProposal()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
