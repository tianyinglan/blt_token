// ============================================================
// 文件 3: scripts/query-vestings.js - 查询归属信息
// ============================================================

const { ethers } = require("hardhat");

async function queryVestings() {
    console.log("🔍 查询归属信息...\n");

    const VESTING_MANAGER_ADDRESS = process.env.VESTING_MANAGER_ADDRESS;
    const vestingManager = await ethers.getContractAt("VestingManager", VESTING_MANAGER_ADDRESS);

    // 查询特定受益人的归属
    const BENEFICIARY_ADDRESS = process.env.BENEFICIARY_ADDRESS;

    if (BENEFICIARY_ADDRESS) {
        console.log(`📋 受益人 ${BENEFICIARY_ADDRESS} 的归属记录:\n`);

        const records = await vestingManager.getBeneficiaryRecords(BENEFICIARY_ADDRESS);

        if (records.length === 0) {
            console.log("  该地址没有归属记录");
        } else {
            for (let i = 0; i < records.length; i++) {
                const record = records[i];
                const typeNames = ["团队", "投资者", "生态系统"];

                console.log(`  归属 #${i}:`);
                console.log(`    类型: ${typeNames[record.vestingType]}`);
                console.log(`    金额: ${ethers.formatEther(record.amount)} WLNK`);
                console.log(`    状态: ${record.isActive ? "激活" : "已撤销"}`);
                console.log(`    创建时间: ${new Date(Number(record.createdAt) * 1000).toLocaleString()}`);
                console.log("");
            }
        }
    }

    // 总体统计
    console.log("📊 总体统计:\n");

    const stats = await vestingManager.getAllStatistics();
    console.log("  团队归属:");
    console.log(`    数量: ${stats.totalTeamVestings}`);
    console.log(`    总额: ${ethers.formatEther(stats.totalTeamAmount)} WLNK\n`);

    console.log("  投资者归属:");
    console.log(`    数量: ${stats.totalInvestorVestings}`);
    console.log(`    总额: ${ethers.formatEther(stats.totalInvestorAmount)} WLNK\n`);

    console.log("  生态系统归属:");
    console.log(`    数量: ${stats.totalEcosystemVestings}`);
    console.log(`    总额: ${ethers.formatEther(stats.totalEcosystemAmount)} WLNK\n`);

    const totalRecords = await vestingManager.getTotalRecords();
    const activeCount = await vestingManager.getActiveVestingCount();

    console.log(`  总归属记录: ${totalRecords}`);
    console.log(`  活跃归属: ${activeCount}`);
    console.log(`  已撤销: ${Number(totalRecords) - Number(activeCount)}\n`);

    // 分页显示最近的归属记录
    console.log("📜 最近10条归属记录:\n");

    const totalRecordsNum = Number(totalRecords);
    const offset = totalRecordsNum > 10 ? totalRecordsNum - 10 : 0;
    const limit = 10;
    const recentRecords = await vestingManager.getRecordsPaginated(offset, limit);

    const typeNames = ["团队", "投资者", "生态系统"];

    for (let i = 0; i < recentRecords.length; i++) {
        const record = recentRecords[i];
        console.log(`  记录 #${offset + i}:`);
        console.log(`    受益人: ${record.beneficiary}`);
        console.log(`    类型: ${typeNames[record.vestingType]}`);
        console.log(`    金额: ${ethers.formatEther(record.amount)} WLNK`);
        console.log(`    状态: ${record.isActive ? "✅ 激活" : "❌ 已撤销"}`);
        console.log("");
    }
}

queryVestings()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
