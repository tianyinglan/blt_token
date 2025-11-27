// ============================================================
// 文件 1: scripts/setup-whitelist.js - 添加白名单
// ============================================================

const { ethers } = require("hardhat");

async function setupWhitelist() {
    console.log("👥 开始配置受益人白名单...\n");

    const VESTING_MANAGER_ADDRESS = process.env.VESTING_MANAGER_ADDRESS;
    if (!VESTING_MANAGER_ADDRESS) {
        console.error("❌ 请在 .env 中设置 VESTING_MANAGER_ADDRESS");
        process.exit(1);
    }

    const vestingManager = await ethers.getContractAt("VestingManager", VESTING_MANAGER_ADDRESS);

    // ========== 配置白名单地址 ==========
    // 根据实际情况修改这些地址
    const whitelistAddresses = {
        team: [
            "0x1111111111111111111111111111111111111111", // 团队成员 1
            "0x2222222222222222222222222222222222222222", // 团队成员 2
            "0x3333333333333333333333333333333333333333", // 顾问 1
        ],
        investors: [
            "0x4444444444444444444444444444444444444444", // 种子轮投资者 1
            "0x5555555555555555555555555555555555555555", // 种子轮投资者 2
            "0x6666666666666666666666666666666666666666", // 私募轮投资者 1
            "0x7777777777777777777777777777777777777777", // 公募轮投资者 1
        ],
        ecosystem: [
            "0x8888888888888888888888888888888888888888", // 流动性挖矿合约
            "0x9999999999999999999999999999999999999999", // 合作伙伴 1
        ]
    };

    // ========== 批量添加白名单 ==========
    console.log("📝 添加团队成员到白名单...");
    let tx = await vestingManager.addToWhitelistBatch(whitelistAddresses.team);
    await tx.wait();
    console.log(`✅ 已添加 ${whitelistAddresses.team.length} 个团队地址\n`);

    console.log("📝 添加投资者到白名单...");
    tx = await vestingManager.addToWhitelistBatch(whitelistAddresses.investors);
    await tx.wait();
    console.log(`✅ 已添加 ${whitelistAddresses.investors.length} 个投资者地址\n`);

    console.log("📝 添加生态系统地址到白名单...");
    tx = await vestingManager.addToWhitelistBatch(whitelistAddresses.ecosystem);
    await tx.wait();
    console.log(`✅ 已添加 ${whitelistAddresses.ecosystem.length} 个生态系统地址\n`);

    // ========== 验证白名单 ==========
    console.log("🔍 验证白名单状态...");

    const allAddresses = [
        ...whitelistAddresses.team,
        ...whitelistAddresses.investors,
        ...whitelistAddresses.ecosystem
    ];

    for (const address of allAddresses) {
        const isWhitelisted = await vestingManager.whitelistedBeneficiaries(address);
        console.log(`  ${address}: ${isWhitelisted ? "✅" : "❌"}`);
    }

    console.log("\n✅ 白名单配置完成!");
    console.log(`总计: ${allAddresses.length} 个地址已加入白名单`);
}

setupWhitelist()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
