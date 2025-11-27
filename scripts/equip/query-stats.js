const { ethers } = require("hardhat");

async function queryStats() {
    console.log("📊 查询EquipmentNFT统计信息\n");

    const EQUIPMENT_NFT_ADDRESS = process.env.EQUIPMENT_NFT_ADDRESS;
    const equipmentNFT = await ethers.getContractAt(
        "EquipmentNFT",
        EQUIPMENT_NFT_ADDRESS
    );

    // ==================== 平台统计 ====================
    console.log("🌐 平台总体统计:");
    console.log("========================================");

    const [totalEquipments, totalInvestment, totalRentalIncome, totalMaintenanceCost] = await equipmentNFT.getStatistics();
    console.log("总设备数:", totalEquipments.toString());
    console.log("总投资额:", ethers.formatUnits(totalInvestment, 6), "USDC");
    console.log("总租金收入:", ethers.formatUnits(totalRentalIncome, 6), "USDC");
    console.log("总维修成本:", ethers.formatUnits(totalMaintenanceCost, 6), "USDC");

    // ==================== 按状态统计 ====================
    console.log("\n📈 设备状态分布:");
    console.log("========================================");

    const statuses = ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"];
    const statusCounts = {};

    // 遍历所有设备来统计状态
    for (let i = 1; i <= Number(totalEquipments); i++) {
        try {
            const equipment = await equipmentNFT.getEquipment(i);
            const statusName = statuses[equipment.status];
            statusCounts[statusName] = (statusCounts[statusName] || 0) + 1;
        } catch (error) {
            // 设备不存在，跳过
            continue;
        }
    }

    for (const status of statuses) {
        console.log(`${status}: ${statusCounts[status] || 0}`);
    }

    // ==================== 按类别统计 ====================
    console.log("\n🏗️ 设备类别统计:");
    console.log("========================================");

    const categoryStats = {};

    // 遍历所有设备来统计类别
    for (let i = 1; i <= Number(totalEquipments); i++) {
        try {
            const equipment = await equipmentNFT.getEquipment(i);
            const category = equipment.category;
            if (!categoryStats[category]) {
                categoryStats[category] = {
                    count: 0,
                    totalValue: BigInt(0),
                    totalInvestment: BigInt(0)
                };
            }
            categoryStats[category].count++;
            categoryStats[category].totalValue += equipment.currentValue;
            categoryStats[category].totalInvestment += equipment.totalInvestment;
        } catch (error) {
            // 设备不存在，跳过
            continue;
        }
    }

    for (const [category, stats] of Object.entries(categoryStats)) {
        if (stats.count > 0) {
            console.log(`\n${category}:`);
            console.log("  设备数量:", stats.count.toString());
            console.log("  总价值:", ethers.formatUnits(stats.totalValue, 6), "USDC");
            console.log("  总投资:", ethers.formatUnits(stats.totalInvestment, 6), "USDC");
            console.log("  平均价值:", ethers.formatUnits(stats.totalValue / BigInt(stats.count), 6), "USDC");
        }
    }

    // ==================== 租赁统计 ====================
    console.log("\n🏠 租赁统计:");
    console.log("========================================");

    let activeRentals = 0;
    let totalRentalValue = BigInt(0);

    for (let i = 1; i <= Number(totalEquipments); i++) {
        try {
            const rentalInfo = await equipmentNFT.getRentalInfo(i);
            if (rentalInfo.isActive) {
                activeRentals++;
                const duration = Number(rentalInfo.endTime) - Number(rentalInfo.startTime);
                const totalRent = (BigInt(duration) / BigInt(86400)) * rentalInfo.dailyRate; // 86400秒 = 1天
                totalRentalValue += totalRent;
            }
        } catch (error) {
            // 设备不存在，跳过
            continue;
        }
    }

    console.log("活跃租赁数:", activeRentals);
    console.log("总租赁价值:", ethers.formatUnits(totalRentalValue, 6), "USDC");
}

queryStats()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });