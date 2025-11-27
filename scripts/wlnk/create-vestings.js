// ============================================================
// 文件 2: scripts/create-vestings.js - 创建归属计划
// ============================================================

const { ethers } = require("hardhat");

async function createVestings() {
    console.log("⏰ 开始创建归属计划...\n");

    const VESTING_MANAGER_ADDRESS = process.env.VESTING_MANAGER_ADDRESS;
    const WLNK_TOKEN_ADDRESS = process.env.WLNK_TOKEN_ADDRESS;

    if (!VESTING_MANAGER_ADDRESS || !WLNK_TOKEN_ADDRESS) {
        console.error("❌ 请在 .env 中设置 VESTING_MANAGER_ADDRESS 和 WLNK_TOKEN_ADDRESS");
        process.exit(1);
    }

    const vestingManager = await ethers.getContractAt("VestingManager", VESTING_MANAGER_ADDRESS);
    const wlnkToken = await ethers.getContractAt("WLNKToken", WLNK_TOKEN_ADDRESS);

    // 检查当前分配情况
    const allocationTracker = await wlnkToken.allocationTracker();
    console.log("📊 当前分配情况:");
    console.log(`团队已铸造: ${ethers.formatEther(allocationTracker.teamMinted)} WLNK`);
    console.log(`投资者已铸造: ${ethers.formatEther(allocationTracker.investorMinted)} WLNK`);
    console.log(`生态系统已铸造: ${ethers.formatEther(allocationTracker.ecosystemMinted)} WLNK`);

    // 检查剩余分配
    const TEAM_ALLOCATION = await wlnkToken.TEAM_ALLOCATION();
    const INVESTOR_ALLOCATION = await wlnkToken.INVESTOR_ALLOCATION();
    const ECOSYSTEM_ALLOCATION = await wlnkToken.ECOSYSTEM_ALLOCATION();

    const remainingTeam = TEAM_ALLOCATION - allocationTracker.teamMinted;
    const remainingInvestor = INVESTOR_ALLOCATION - allocationTracker.investorMinted;
    const remainingEcosystem = ECOSYSTEM_ALLOCATION - allocationTracker.ecosystemMinted;

    console.log(`\n📈 剩余分配:`);
    console.log(`团队剩余: ${ethers.formatEther(remainingTeam)} WLNK`);
    console.log(`投资者剩余: ${ethers.formatEther(remainingInvestor)} WLNK`);
    console.log(`生态系统剩余: ${ethers.formatEther(remainingEcosystem)} WLNK\n`);

    // ========== 1. 创建团队归属 ==========
    console.log("👥 创建团队归属计划...\n");

    if (remainingTeam > 0) {
        const teamVestings = [
            {
                beneficiary: "0x1111111111111111111111111111111111111111",
                amount: remainingTeam > ethers.parseEther("20000000") ? ethers.parseEther("20000000") : remainingTeam,
                name: "创始人 1"
            },
            {
                beneficiary: "0x2222222222222222222222222222222222222222",
                amount: remainingTeam > ethers.parseEther("35000000") ? ethers.parseEther("15000000") : (remainingTeam > ethers.parseEther("20000000") ? remainingTeam - ethers.parseEther("20000000") : 0n),
                name: "创始人 2"
            },
            {
                beneficiary: "0x3333333333333333333333333333333333333333",
                amount: remainingTeam > ethers.parseEther("40000000") ? ethers.parseEther("5000000") : (remainingTeam > ethers.parseEther("35000000") ? remainingTeam - ethers.parseEther("35000000") : 0n),
                name: "技术顾问"
            }
        ].filter(v => v.amount > 0);

        if (teamVestings.length > 0) {
            const teamBeneficiaries = teamVestings.map(v => v.beneficiary);
            const teamAmounts = teamVestings.map(v => v.amount);

            try {
                let tx = await vestingManager.createTeamVestingBatch(teamBeneficiaries, teamAmounts);
                let receipt = await tx.wait();

                console.log("✅ 团队归属创建成功!");
                for (let i = 0; i < teamVestings.length; i++) {
                    console.log(`  ${teamVestings[i].name}: ${ethers.formatEther(teamVestings[i].amount)} WLNK`);
                }
                console.log(`  Gas 使用: ${receipt.gasUsed.toString()}\n`);
            } catch (error) {
                console.error("❌ 团队归属创建失败:", error.message);
            }
        } else {
            console.log("⚠️  团队分配已用完，跳过团队归属创建\n");
        }
    } else {
        console.log("⚠️  团队分配已用完，跳过团队归属创建\n");
    }

    // ========== 2. 创建投资者归属 ==========
    console.log("💰 创建投资者归属计划...\n");

    if (remainingInvestor > 0) {
        console.log(`  剩余投资者分配: ${ethers.formatEther(remainingInvestor)} WLNK\n`);

        // 种子轮（12个月锁仓）
        console.log("  种子轮投资者 (12个月锁仓)...");
        const seedAmount1 = remainingInvestor > ethers.parseEther("30000000") ? ethers.parseEther("30000000") : remainingInvestor;
        const seedAmount2 = remainingInvestor > ethers.parseEther("55000000") ? ethers.parseEther("25000000") : (remainingInvestor > ethers.parseEther("30000000") ? remainingInvestor - ethers.parseEther("30000000") : 0n);

        const seedInvestors = [
            {
                beneficiary: "0x4444444444444444444444444444444444444444",
                amount: seedAmount1,
            },
            {
                beneficiary: "0x5555555555555555555555555555555555555555",
                amount: seedAmount2,
            }
        ].filter(v => v.amount > 0);

        if (seedInvestors.length > 0) {
            const seedBeneficiaries = seedInvestors.map(v => v.beneficiary);
            const seedAmounts = seedInvestors.map(v => v.amount);

            try {
                let tx = await vestingManager.createInvestorVestingBatch(
                    seedBeneficiaries,
                    seedAmounts,
                    "seed"
                );
                await tx.wait();
                console.log(`  ✅ 创建 ${seedInvestors.length} 个种子轮归属`);
                console.log(`    种子轮1: ${ethers.formatEther(seedAmount1)} WLNK`);
                if (seedAmount2 > 0) {
                    console.log(`    种子轮2: ${ethers.formatEther(seedAmount2)} WLNK`);
                }
            } catch (error) {
                console.error("❌ 种子轮归属创建失败:", error.message);
            }
        }

        // 更新剩余分配
        const usedInSeed = seedAmount1 + seedAmount2;
        const newRemainingInvestor = remainingInvestor - usedInSeed;

        if (newRemainingInvestor > 0) {
            // 私募轮（9个月锁仓）
            console.log("\n  私募轮投资者 (9个月锁仓)...");
            const privateAmount = newRemainingInvestor > ethers.parseEther("40000000") ? ethers.parseEther("40000000") : newRemainingInvestor;

            const privateInvestors = [
                {
                    beneficiary: "0x6666666666666666666666666666666666666666",
                    amount: privateAmount,
                }
            ].filter(v => v.amount > 0);

            if (privateInvestors.length > 0) {
                const privateBeneficiaries = privateInvestors.map(v => v.beneficiary);
                const privateAmounts = privateInvestors.map(v => v.amount);

                try {
                    let tx = await vestingManager.createInvestorVestingBatch(
                        privateBeneficiaries,
                        privateAmounts,
                        "private"
                    );
                    await tx.wait();
                    console.log(`  ✅ 创建 ${privateInvestors.length} 个私募轮归属`);
                    console.log(`    私募轮: ${ethers.formatEther(privateAmount)} WLNK`);
                } catch (error) {
                    console.error("❌ 私募轮归属创建失败:", error.message);
                }
            }

            // 更新剩余分配
            const usedInPrivate = privateAmount;
            const finalRemainingInvestor = newRemainingInvestor - usedInPrivate;

            if (finalRemainingInvestor > 0) {
                // 公募轮（6个月锁仓）
                console.log("\n  公募轮投资者 (6个月锁仓)...");
                const publicAmount = finalRemainingInvestor;

                const publicInvestors = [
                    {
                        beneficiary: "0x7777777777777777777777777777777777777777",
                        amount: publicAmount,
                    }
                ].filter(v => v.amount > 0);

                if (publicInvestors.length > 0) {
                    const publicBeneficiaries = publicInvestors.map(v => v.beneficiary);
                    const publicAmounts = publicInvestors.map(v => v.amount);

                    try {
                        let tx = await vestingManager.createInvestorVestingBatch(
                            publicBeneficiaries,
                            publicAmounts,
                            "public"
                        );
                        await tx.wait();
                        console.log(`  ✅ 创建 ${publicInvestors.length} 个公募轮归属`);
                        console.log(`    公募轮: ${ethers.formatEther(publicAmount)} WLNK\n`);
                    } catch (error) {
                        console.error("❌ 公募轮归属创建失败:", error.message);
                    }
                }
            }
        }
    } else {
        console.log("⚠️  投资者分配已用完，跳过投资者归属创建\n");
    }

    // ========== 3. 创建生态系统归属 ==========
    console.log("🌱 创建生态系统归属计划...\n");

    if (remainingEcosystem > 0) {
        const now = Math.floor(Date.now() / 1000) + 300; // 5分钟后开始，确保是未来时间
        const oneYear = 365 * 24 * 60 * 60;

        const ecosystemVestings = [
            {
                beneficiary: "0x8888888888888888888888888888888888888888",
                amount: remainingEcosystem > ethers.parseEther("40000000") ? ethers.parseEther("40000000") : remainingEcosystem,
                startTime: now,
                duration: oneYear,
                name: "流动性挖矿 - 第1年"
            },
            {
                beneficiary: "0x9999999999999999999999999999999999999999",
                amount: remainingEcosystem > ethers.parseEther("60000000") ? ethers.parseEther("20000000") : (remainingEcosystem > ethers.parseEther("40000000") ? remainingEcosystem - ethers.parseEther("40000000") : 0n),
                startTime: now,
                duration: 2 * oneYear,
                name: "合作伙伴奖励 - 2年"
            }
        ].filter(v => v.amount > 0);

        if (ecosystemVestings.length > 0) {
            const ecosystemBeneficiaries = ecosystemVestings.map(v => v.beneficiary);
            const ecosystemAmounts = ecosystemVestings.map(v => v.amount);
            const ecosystemStartTimes = ecosystemVestings.map(v => v.startTime);
            const ecosystemDurations = ecosystemVestings.map(v => v.duration);

            try {
                let tx = await vestingManager.createEcosystemVestingBatch(
                    ecosystemBeneficiaries,
                    ecosystemAmounts,
                    ecosystemStartTimes,
                    ecosystemDurations
                );
                await tx.wait();

                console.log("✅ 生态系统归属创建成功!");
                for (const vesting of ecosystemVestings) {
                    console.log(`  ${vesting.name}: ${ethers.formatEther(vesting.amount)} WLNK`);
                }
                console.log("");
            } catch (error) {
                console.error("❌ 生态系统归属创建失败:", error.message);
            }
        } else {
            console.log("⚠️  生态系统分配已用完，跳过生态系统归属创建\n");
        }
    } else {
        console.log("⚠️  生态系统分配已用完，跳过生态系统归属创建\n");
    }

    // ========== 4. 查询统计信息 ==========
    console.log("📊 归属统计信息:\n");

    try {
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
        console.log(`  总归属记录数: ${totalRecords}\n`);

        console.log("✅ 所有归属计划创建完成!");
    } catch (error) {
        console.error("❌ 查询统计信息失败:", error.message);
    }
}

createVestings()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });