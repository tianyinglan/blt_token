// ============================================================
// 文件 3: scripts/execute-proposal.js - 执行提案
// ============================================================

const { ethers } = require("hardhat");

async function executeProposal() {
    console.log("⚡ 执行治理提案...\n");

    const GOVERNANCE_DAO_ADDRESS = process.env.GOVERNANCE_DAO_ADDRESS;
    const PROPOSAL_ID = process.argv[2];

    if (!GOVERNANCE_DAO_ADDRESS) {
        console.error("❌ 请设置 GOVERNANCE_DAO_ADDRESS");
        process.exit(1);
    }

    if (!PROPOSAL_ID) {
        console.error("❌ 请提供提案 ID");
        process.exit(1);
    }

    const [executor] = await ethers.getSigners();
    const governanceDAO = await ethers.getContractAt("WLNKGovernanceDAO", GOVERNANCE_DAO_ADDRESS);

    // 查询提案状态
    const state = await governanceDAO.getProposalStateText(PROPOSAL_ID);
    const proposalInfo = await governanceDAO.getProposalInfo(PROPOSAL_ID);

    console.log("📋 提案信息:");
    console.log("  提案 ID:", PROPOSAL_ID);
    console.log("  状态:", state);
    console.log("  已执行:", proposalInfo.executed ? "是" : "否");
    console.log("");

    // 检查状态
    if (state === "Executed") {
        console.log("✅ 提案已经执行过了");
        process.exit(0);
    }

    if (state !== "Succeeded" && state !== "Queued") {
        console.error("❌ 提案未通过或未排队，无法执行");
        console.log("当前状态:", state);
        console.log("\n提案必须先通过投票并排队后才能执行");
        process.exit(1);
    }

    console.log("执行者:", executor.address);
    console.log("⚠️  注意: 执行需要等待 Timelock 延迟期结束（2天）");
    console.log("");

    // 注意：实际执行需要提案的完整参数（targets, values, calldatas, descriptionHash）
    // 这些参数需要从提案创建时保存，或从链上事件中读取
    console.log("⚠️  警告: 此脚本需要提案的完整参数");
    console.log("请使用 governanceDAO.execute() 手动执行");
    console.log("");
    console.log("示例:");
    console.log("const descriptionHash = ethers.keccak256(ethers.toUtf8Bytes(description));");
    console.log("await governanceDAO.execute(targets, values, calldatas, descriptionHash);");
}

executeProposal()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });