const { ethers } = require("hardhat");

async function demonstrateLifecycle() {
    console.log("🔄 设备生命周期管理示例\n");

    const signers = await ethers.getSigners();
    const deployer = signers[0];
    const investor = signers[0]; // 使用同一个账户作为投资人
    const tenant = signers[0];   // 使用同一个账户作为租户

    const EQUIPMENT_NFT_ADDRESS = process.env.EQUIPMENT_NFT_ADDRESS;

    const equipmentNFT = await ethers.getContractAt(
        "EquipmentNFT",
        EQUIPMENT_NFT_ADDRESS
    );

    // 首先检查现有设备
    const totalSupply = await equipmentNFT.totalSupply();
    console.log("📊 当前设备总数:", totalSupply.toString());

    let equipmentId;
    if (totalSupply > 0) {
        // 使用第一个设备
        equipmentId = 1;
        console.log("📋 使用现有设备 ID:", equipmentId);

        // 检查设备当前状态
        const equipment = await equipmentNFT.getEquipment(equipmentId);
        console.log("当前设备状态:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][equipment.status]);
        console.log("当前总投资:", ethers.formatUnits(equipment.totalInvestment, 6), "USDC");
    } else {
        console.log("❌ 没有找到任何设备，请先创建设备");
        return;
    }

    // ==================== 1. 投资设备 ====================
    console.log("\n💰 步骤1: 投资人投资设备...");

    const investmentAmount = ethers.parseUnits("50000", 6); // 减少投资金额
    console.log("投资金额:", ethers.formatUnits(investmentAmount, 6), "USDC");

    try {
        await equipmentNFT.addInvestment(equipmentId, investmentAmount, { value: investmentAmount });
        console.log("✅ 投资成功");
    } catch (error) {
        console.log("⚠️ 投资失败，可能已经投资过或设备状态不允许投资:", error.message);
        // 继续执行其他步骤
    }

    let equipment = await equipmentNFT.getEquipment(equipmentId);
    console.log("总投资:", ethers.formatUnits(equipment.totalInvestment, 6), "USDC");
    console.log("状态:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][equipment.status]);

    // ==================== 2. 标记设备已购买 ====================
    console.log("\n🏭 步骤2: 租赁公司购买设备...");

    // 检查当前状态，如果不是FUNDED则设置为FUNDED
    if (equipment.status !== 1) { // 1 = FUNDED
        console.log("设置设备状态为FUNDED...");
        try {
            await equipmentNFT.updateEquipmentStatus(equipmentId, 1); // 1 = FUNDED
            console.log("✅ 状态更新成功");
        } catch (error) {
            console.log("⚠️ 状态更新失败:", error.message);
        }
    } else {
        console.log("设备已经是FUNDED状态");
    }

    equipment = await equipmentNFT.getEquipment(equipmentId);
    console.log("更新时间:", new Date(Number(equipment.updatedAt) * 1000).toLocaleString());
    console.log("状态:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][equipment.status]);

    // ==================== 3. 租赁设备 ====================
    console.log("\n🤝 步骤3: 租赁给使用方...");

    const dailyRate = ethers.parseUnits("137", 6); // 日租金 137 USDC (年租金 50,000 / 365)
    const duration = 365 * 24 * 60 * 60; // 1年租赁期（秒）

    // 先检查设备状态
    equipment = await equipmentNFT.getEquipment(equipmentId);
    console.log("当前设备状态:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][equipment.status]);

    // 如果设备已经是RENTED状态，跳过租赁步骤
    if (equipment.status === 3) { // 3 = RENTED
        console.log("设备已经在租赁中，跳过租赁步骤");
    } else {
        // 确保设备状态为FUNDED或PURCHASED才能开始租赁
        if (equipment.status !== 1 && equipment.status !== 2) { // 1 = FUNDED, 2 = PURCHASED
            console.log("设置设备状态为FUNDED以开始租赁...");
            try {
                await equipmentNFT.updateEquipmentStatus(equipmentId, 1); // 1 = FUNDED
                equipment = await equipmentNFT.getEquipment(equipmentId);
                console.log("更新后设备状态:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][equipment.status]);
            } catch (error) {
                console.log("⚠️ 状态更新失败:", error.message);
            }
        }

        console.log("租户地址:", tenant.address);
        console.log("日租金:", ethers.formatUnits(dailyRate, 6), "USDC");
        console.log("租赁时长:", duration / (24 * 60 * 60), "天");

        try {
            await equipmentNFT.startRental(equipmentId, tenant.address, dailyRate, duration);
            console.log("✅ 租赁开始成功");
        } catch (error) {
            console.log("⚠️ 租赁开始失败:", error.message);
        }
    }

    equipment = await equipmentNFT.getEquipment(equipmentId);
    const rentalInfo = await equipmentNFT.getRentalInfo(equipmentId);
    console.log("租户:", rentalInfo.renter);
    console.log("租赁开始:", new Date(Number(rentalInfo.startTime) * 1000).toLocaleString());
    console.log("租赁结束:", new Date(Number(rentalInfo.endTime) * 1000).toLocaleString());
    console.log("日租金:", ethers.formatUnits(rentalInfo.dailyRate, 6), "USDC");
    console.log("租赁是否活跃:", rentalInfo.isActive);
    console.log("状态:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][equipment.status]);

    // ==================== 4. 记录维修 ====================
    console.log("\n🔧 步骤4: 记录设备维修...");

    try {
        await equipmentNFT.updateEquipmentStatus(equipmentId, 4); // 4 = MAINTENANCE
        console.log("✅ 设备状态已设置为MAINTENANCE");
    } catch (error) {
        console.log("⚠️ 状态更新失败:", error.message);
    }

    try {
        await equipmentNFT.recordMaintenance(
            equipmentId,
            "更换液压系统",
            ethers.parseUnits("5000", 6),
            "专业维修公司"
        );
        console.log("✅ 维修记录已添加");
    } catch (error) {
        console.log("⚠️ 维修记录添加失败:", error.message);
    }

    equipment = await equipmentNFT.getEquipment(equipmentId);
    console.log("状态:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][equipment.status]);

    const maintenanceHistory = await equipmentNFT.getMaintenanceRecords(equipmentId);
    console.log("维修记录数:", maintenanceHistory.length);

    // 计算总维修成本
    let totalMaintenanceCost = 0n;
    for (const record of maintenanceHistory) {
        totalMaintenanceCost += record.cost;
    }
    console.log("总维修成本:", ethers.formatUnits(totalMaintenanceCost, 6), "USDC");

    // ==================== 5. 维修完成 ====================
    console.log("\n✅ 步骤5: 维修完成，恢复租赁状态...");

    try {
        await equipmentNFT.updateEquipmentStatus(equipmentId, 3); // 3 = RENTED
        console.log("✅ 设备状态已恢复为RENTED");
    } catch (error) {
        console.log("⚠️ 状态更新失败:", error.message);
    }

    equipment = await equipmentNFT.getEquipment(equipmentId);
    console.log("状态:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][equipment.status]);

    // ==================== 6. 查询设备信息 ====================
    console.log("\n👥 步骤6: 查询设备详细信息...");

    equipment = await equipmentNFT.getEquipment(equipmentId);
    console.log("设备名称:", equipment.name);
    console.log("设备类别:", equipment.category);
    console.log("购买价格:", ethers.formatUnits(equipment.purchasePrice, 6), "USDC");
    console.log("当前价值:", ethers.formatUnits(equipment.currentValue, 6), "USDC");
    console.log("总投资:", ethers.formatUnits(equipment.totalInvestment, 6), "USDC");
    console.log("总租金收入:", ethers.formatUnits(equipment.totalRentalIncome, 6), "USDC");
    console.log("总维修成本:", ethers.formatUnits(equipment.totalMaintenanceCost, 6), "USDC");

    console.log("\n✨ 生命周期演示完成!");
}

demonstrateLifecycle()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });