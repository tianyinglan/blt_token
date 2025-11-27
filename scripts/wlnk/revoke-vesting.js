// ============================================================
// 文件 4: scripts/revoke-vesting.js - 撤销归属
// ============================================================

const { ethers } = require("hardhat");

async function revokeVesting() {
    console.log("⚠️  撤销归属计划...\n");

    const VESTING_MANAGER_ADDRESS = process.env.VESTING_MANAGER_ADDRESS;
    const vestingManager = await ethers.getContractAt("VestingManager", VESTING_MANAGER_ADDRESS);

    // 从环境变量或命令行获取要撤销的记录ID
    const recordId = process.env.RECORD_ID || process.argv[2];

    if (!recordId) {
        console.error("❌ 请提供归属记录ID");
        console.log("用法:");
        console.log("  方式1: RECORD_ID=123 npx hardhat run scripts/wlnk/revoke-vesting.js --network amoy");
        console.log("  方式2: npx hardhat run scripts/wlnk/revoke-vesting.js --network amoy 123");
        console.log("");
        console.log("💡 提示: 使用 query-vestings.js 查看可用的记录ID");
        process.exit(1);
    }

    // 查询归属记录信息
    const records = await vestingManager.vestingRecords(recordId);

    console.log("📋 归属记录信息:");
    console.log(`  记录ID: ${recordId}`);
    console.log(`  受益人: ${records.beneficiary}`);
    console.log(`  金额: ${ethers.formatEther(records.amount)} WLNK`);
    console.log(`  状态: ${records.isActive ? "激活" : "已撤销"}`);
    console.log("");

    if (!records.isActive) {
        console.log("⚠️  该归属已被撤销");
        process.exit(0);
    }

    // 确认撤销
    console.log("⚠️  警告: 撤销操作不可逆!");
    console.log("未归属的代币将返还到国库\n");

    // 执行撤销
    const tx = await vestingManager.revokeVesting(recordId);
    console.log("⏳ 等待交易确认...");

    const receipt = await tx.wait();
    console.log(`✅ 归属已撤销! Gas 使用: ${receipt.gasUsed.toString()}`);
    console.log(`交易哈希: ${receipt.hash}\n`);
}

revokeVesting()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });