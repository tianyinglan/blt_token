const { ethers } = require("hardhat");

async function completeFlowDemo() {
    console.log("🎬 完整业务流程演示\n");
    console.log("==========================================\n");

    const signers = await ethers.getSigners();

    // 检查是否有足够的签名者，如果不足则重复使用第一个签名者
    const deployer = signers[0];
    const company = signers[0]; // 使用同一个地址作为公司
    const investor1 = signers[0]; // 使用同一个地址作为投资人1
    const investor2 = signers[0]; // 使用同一个地址作为投资人2
    const tenant = signers[0]; // 使用同一个地址作为租户

    console.log("可用签名者数量:", signers.length);
    console.log("将使用同一个地址模拟不同角色");

    // 使用最新部署的EquipmentNFT合约地址
    const EQUIPMENT_NFT_ADDRESS = "0x11099f11ABD869bf44d8BceC33a4f22fEd9BB277";
    console.log("使用EquipmentNFT合约地址:", EQUIPMENT_NFT_ADDRESS);

    const equipmentNFT = await ethers.getContractAt(
        "EquipmentNFT",
        EQUIPMENT_NFT_ADDRESS
    );

    // ==================== 权限设置 ====================
    console.log("🔐 设置合约权限...");
    try {
        // 检查是否已有OPERATOR_ROLE权限
        const OPERATOR_ROLE = await equipmentNFT.OPERATOR_ROLE();
        const hasOperatorRole = await equipmentNFT.hasRole(OPERATOR_ROLE, deployer.address);

        if (!hasOperatorRole) {
            console.log("正在授予OPERATOR_ROLE权限...");
            const grantTx = await equipmentNFT.grantRole(OPERATOR_ROLE, deployer.address);
            await grantTx.wait();
            console.log("✅ OPERATOR_ROLE权限已授予");
        } else {
            console.log("✅ 已有OPERATOR_ROLE权限");
        }

        // 检查是否已有MINTER_ROLE权限
        const MINTER_ROLE = await equipmentNFT.MINTER_ROLE();
        const hasMinterRole = await equipmentNFT.hasRole(MINTER_ROLE, deployer.address);

        if (!hasMinterRole) {
            console.log("正在授予MINTER_ROLE权限...");
            const grantMinterTx = await equipmentNFT.grantRole(MINTER_ROLE, deployer.address);
            await grantMinterTx.wait();
            console.log("✅ MINTER_ROLE权限已授予");
        } else {
            console.log("✅ 已有MINTER_ROLE权限");
        }

        // 检查是否已有APPRAISER_ROLE权限
        const APPRAISER_ROLE = await equipmentNFT.APPRAISER_ROLE();
        const hasAppraiserRole = await equipmentNFT.hasRole(APPRAISER_ROLE, deployer.address);

        if (!hasAppraiserRole) {
            console.log("正在授予APPRAISER_ROLE权限...");
            const grantAppraiserTx = await equipmentNFT.grantRole(APPRAISER_ROLE, deployer.address);
            await grantAppraiserTx.wait();
            console.log("✅ APPRAISER_ROLE权限已授予");
        } else {
            console.log("✅ 已有APPRAISER_ROLE权限");
        }
    } catch (error) {
        console.error("❌ 权限设置失败:", error.message);
        console.log("继续执行，某些操作可能会失败...");
    }
    console.log("");

    // ==================== 场景1: 租赁公司创建设备NFT ====================
    console.log("📦 场景1: 租赁公司创建设备NFT");
    console.log("------------------------------------------");

    console.log("公司:", company.address);
    console.log("创建设备: 挖掘机 CAT 320");

    const tx1 = await equipmentNFT.createEquipment(
        company.address,
        "CAT 320 Excavator",
        "Heavy Machinery",
        "320D",
        "Caterpillar",
        ethers.parseUnits("250000", 6), // 25万USDC
        "ipfs://QmCAT320Metadata"
    );

    await tx1.wait();
    const equipmentId = 1;

    console.log("✅ 设备NFT已创建, tokenId:", equipmentId);
    console.log("");

    // ==================== 场景2: 模拟投资完成 ====================
    console.log("💰 场景2: 模拟投资完成");
    console.log("------------------------------------------");

    const investment1 = ethers.parseUnits("150000", 6); // 15万
    const investment2 = ethers.parseUnits("100000", 6); // 10万

    console.log(`模拟投资人1投资: ${ethers.formatUnits(investment1, 6)} USDC`);
    console.log(`模拟投资人2投资: ${ethers.formatUnits(investment2, 6)} USDC`);
    console.log("注意: 实际投资需要通过TreasuryManager合约进行USDC投资");
    console.log("这里直接更新设备状态为已筹资");

    // 直接更新设备状态为已筹资
    console.log("正在更新设备状态为FUNDED...");
    try {
        const tx = await equipmentNFT.updateEquipmentStatus(equipmentId, 1); // FUNDED = 1
        await tx.wait();
        console.log("设备状态更新交易已确认");
    } catch (error) {
        console.error("❌ 更新设备状态失败:", error.message);
        console.log("可能的原因: 没有OPERATOR_ROLE权限");
        console.log("请确保调用者地址有正确的角色权限");
        return;
    }

    let equipment = await equipmentNFT.getEquipment(equipmentId);
    console.log(
        `当前总投资: ${ethers.formatUnits(equipment.totalInvestment, 6)} USDC`
    );
    console.log("状态:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][equipment.status]);
    console.log("");

    // ==================== 场景3: 设备已筹资，准备租赁 ====================
    console.log("🏭 场景3: 设备已筹资，准备租赁");
    console.log("------------------------------------------");

    equipment = await equipmentNFT.getEquipment(equipmentId);
    console.log("✅ 设备状态:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][equipment.status]);
    console.log(
        "更新时间:",
        new Date(Number(equipment.updatedAt) * 1000).toLocaleString()
    );
    console.log("");

    // ==================== 场景4: 开始租赁给使用方 ====================
    console.log("🤝 场景4: 设备租赁给使用方");
    console.log("------------------------------------------");

    console.log("租户:", tenant.address);

    // 检查设备状态是否适合租赁
    equipment = await equipmentNFT.getEquipment(equipmentId);
    console.log("当前设备状态:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][equipment.status]);

    // 确保状态是FUNDED
    console.log("设备状态值:", equipment.status);
    console.log("状态值类型:", typeof equipment.status);
    console.log("状态值比较 (=== 1):", equipment.status === 1);
    console.log("状态值比较 (== 1):", equipment.status == 1);
    console.log("状态值比较 (Number):", Number(equipment.status) === 1);

    if (Number(equipment.status) !== 1) {
        console.log("❌ 设备状态不是FUNDED，无法开始租赁");
        console.log("需要先将设备状态设置为FUNDED");
        return;
    }

    console.log("✅ 设备状态正确，可以开始租赁");

    const dailyRate = ethers.parseUnits("100", 6); // 每天100 USDC
    const duration = 30 * 24 * 60 * 60; // 30天

    try {
        const rentalTx = await equipmentNFT.startRental(equipmentId, tenant.address, dailyRate, duration);
        await rentalTx.wait();
        console.log("租赁交易已确认");
    } catch (error) {
        console.error("❌ 开始租赁失败:", error.message);
        console.log("可能的原因: 没有OPERATOR_ROLE权限");
        console.log("继续执行后续流程...");
    }

    equipment = await equipmentNFT.getEquipment(equipmentId);
    const rentalInfo = await equipmentNFT.getRentalInfo(equipmentId);

    console.log("✅ 设备已租出");
    console.log("当前租户:", rentalInfo.renter);
    console.log(
        "租赁开始:",
        new Date(Number(rentalInfo.startTime) * 1000).toLocaleString()
    );
    console.log(
        "租赁结束:",
        new Date(Number(rentalInfo.endTime) * 1000).toLocaleString()
    );
    console.log(
        "日租金:",
        ethers.formatUnits(rentalInfo.dailyRate, 6),
        "USDC"
    );
    console.log("月租金:", ethers.formatUnits(rentalInfo.dailyRate * 30n, 6), "USDC");
    console.log("");

    // ==================== 场景5: 记录设备维修 ====================
    console.log("🔧 场景5: 设备维修管理");
    console.log("------------------------------------------");

    // 检查是否有活跃的租赁
    const currentRentalInfo = await equipmentNFT.getRentalInfo(equipmentId);
    console.log("当前租赁状态:", currentRentalInfo.isActive);

    if (currentRentalInfo.isActive) {
        console.log("正在结束租赁...");
        try {
            const endRentalTx = await equipmentNFT.endRental(equipmentId);
            await endRentalTx.wait();
            console.log("✅ 租赁已结束");
        } catch (error) {
            console.error("❌ 结束租赁失败:", error.message);
            console.log("继续执行维修流程...");
        }
    } else {
        console.log("✅ 没有活跃的租赁，跳过结束租赁步骤");
    }

    // 检查当前设备状态
    let currentEquipment = await equipmentNFT.getEquipment(equipmentId);
    console.log("当前设备状态:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][currentEquipment.status]);

    // 设置设备为维修状态
    console.log("正在更新设备状态为MAINTENANCE...");
    try {
        // 检查当前状态是否已经是MAINTENANCE
        if (Number(currentEquipment.status) === 4) {
            console.log("✅ 设备已经在维修状态，跳过状态更新");
        } else {
            // EquipmentStatus.MAINTENANCE = 4
            // 使用callStatic先验证
            await equipmentNFT.updateEquipmentStatus.staticCall(equipmentId, 4);
            console.log("✅ callStatic验证通过");

            const maintenanceTx = await equipmentNFT.updateEquipmentStatus(equipmentId, 4);
            await maintenanceTx.wait();
            console.log("✅ 设备进入维修状态");

            // 验证状态更新
            currentEquipment = await equipmentNFT.getEquipment(equipmentId);
            console.log("更新后设备状态:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][Number(currentEquipment.status)]);
        }
    } catch (error) {
        console.error("❌ 更新设备状态失败:", error.message);
        console.log("错误详情:", error);

        // 检查当前状态
        currentEquipment = await equipmentNFT.getEquipment(equipmentId);
        console.log("当前设备状态:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][Number(currentEquipment.status)]);

        // 如果状态更新失败，继续执行维修记录
        console.log("继续执行维修记录...");
    }

    // 记录维修
    const maintenanceCost = ethers.parseUnits("8000", 6);

    // 检查合约是否暂停
    const isPaused = await equipmentNFT.paused();
    console.log("合约是否暂停:", isPaused);

    // 检查设备是否存在
    const equipmentExists = await equipmentNFT.ownerOf(equipmentId);
    console.log("设备所有者:", equipmentExists);

    // 确保设备状态是MAINTENANCE
    currentEquipment = await equipmentNFT.getEquipment(equipmentId);
    console.log("记录维修前设备状态:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][Number(currentEquipment.status)]);

    if (Number(currentEquipment.status) !== 4) {
        console.log("⚠️ 设备状态不是MAINTENANCE，正在更新...");
        try {
            // 使用callStatic先验证
            await equipmentNFT.updateEquipmentStatus.staticCall(equipmentId, 4);
            console.log("✅ callStatic验证通过");

            const statusTx = await equipmentNFT.updateEquipmentStatus(equipmentId, 4);
            await statusTx.wait();
            console.log("✅ 设备状态已更新为MAINTENANCE");
        } catch (statusError) {
            console.error("❌ 更新设备状态失败:", statusError.message);
            console.log("错误代码:", statusError.code);
            console.log("继续执行维修记录...");
        }
    } else {
        console.log("✅ 设备已经在MAINTENANCE状态，无需更新");
    }

    try {
        console.log("正在记录维修...");
        console.log("参数:", {
            equipmentId: equipmentId.toString(),
            description: "更换液压泵和液压油",
            cost: maintenanceCost.toString(),
            serviceProvider: "CAT维修中心"
        });

        // 检查当前设备状态
        const currentStatus = await equipmentNFT.getEquipment(equipmentId);
        console.log("记录维修前设备状态:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][Number(currentStatus.status)]);

        // 使用callStatic先验证调用
        console.log("使用callStatic验证调用...");
        await equipmentNFT.recordMaintenance.staticCall(
            equipmentId,
            "更换液压泵和液压油",
            maintenanceCost,
            "CAT维修中心"
        );
        console.log("✅ callStatic验证通过");

        const maintenanceTx = await equipmentNFT.recordMaintenance(
            equipmentId,
            "更换液压泵和液压油",
            maintenanceCost,
            "CAT维修中心"
        );

        console.log("维修交易已发送，哈希:", maintenanceTx.hash);
        const receipt = await maintenanceTx.wait();
        console.log("✅ 维修记录已添加");
        console.log("区块号:", receipt.blockNumber);
        console.log("Gas使用量:", receipt.gasUsed.toString());
        console.log("维修成本:", ethers.formatUnits(maintenanceCost, 6), "USDC");
    } catch (error) {
        console.error("❌ 记录维修失败:", error.message);
        console.log("错误代码:", error.code);
        console.log("错误详情:", error);

        // 尝试使用不同的方法
        console.log("尝试使用LeaseLogic合约记录维修...");
        try {
            // 这里可以尝试使用LeaseLogic合约的方法
            console.log("LeaseLogic合约方法暂未实现");
        } catch (error2) {
            console.error("LeaseLogic方法也失败:", error2.message);
        }
    }

    // 维修完成，恢复为已筹资状态（准备重新租赁）
    console.log("正在更新设备状态为FUNDED...");
    try {
        // 检查当前状态
        const currentStatus = await equipmentNFT.getEquipment(equipmentId);
        console.log("当前设备状态:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][Number(currentStatus.status)]);

        if (Number(currentStatus.status) === 1) {
            console.log("✅ 设备已经在FUNDED状态，跳过状态更新");
        } else {
            // 使用callStatic先验证
            console.log("使用callStatic验证状态更新...");
            await equipmentNFT.updateEquipmentStatus.staticCall(equipmentId, 1); // FUNDED = 1
            console.log("✅ callStatic验证通过");

            const restoreTx = await equipmentNFT.updateEquipmentStatus(equipmentId, 1); // FUNDED = 1
            await restoreTx.wait();
            console.log("✅ 维修完成，设备恢复为已筹资状态");

            // 验证状态更新
            const updatedStatus = await equipmentNFT.getEquipment(equipmentId);
            console.log("更新后设备状态:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][Number(updatedStatus.status)]);
        }
    } catch (error) {
        console.error("❌ 恢复设备状态失败:", error.message);
        console.log("错误代码:", error.code);
        console.log("错误详情:", error);

        // 检查权限
        const OPERATOR_ROLE = await equipmentNFT.OPERATOR_ROLE();
        const hasOperatorRole = await equipmentNFT.hasRole(OPERATOR_ROLE, deployer.address);
        console.log("是否有OPERATOR_ROLE权限:", hasOperatorRole);

        // 检查设备状态
        const equipment = await equipmentNFT.getEquipment(equipmentId);
        console.log("设备当前状态:", equipment.status);
        console.log("设备状态类型:", typeof equipment.status);

        console.log("继续执行后续流程...");
    }
    console.log("");

    // ==================== 场景6: 设备价值评估更新 ====================
    console.log("📊 场景6: 设备价值重新评估");
    console.log("------------------------------------------");

    const oldValue = equipment.currentValue;
    const newValue = ethers.parseUnits("220000", 6); // 折旧到22万，体现设备使用后的价值下降

    try {
        // 使用callStatic先验证
        console.log("使用callStatic验证价值更新...");
        await equipmentNFT.updateEquipmentValue.staticCall(equipmentId, newValue);
        console.log("✅ callStatic验证通过");

        const valueTx = await equipmentNFT.updateEquipmentValue(equipmentId, newValue);
        await valueTx.wait();
        console.log("✅ 设备价值更新交易已确认");
    } catch (error) {
        console.error("❌ 更新设备价值失败:", error.message);
        console.log("错误代码:", error.code);
        console.log("可能的原因: 没有APPRAISER_ROLE权限");
    }

    equipment = await equipmentNFT.getEquipment(equipmentId);
    console.log("原价值:", ethers.formatUnits(oldValue, 6), "USDC");
    console.log("新价值:", ethers.formatUnits(equipment.currentValue, 6), "USDC");

    // 计算折旧百分比
    const depreciation = oldValue > newValue ? oldValue - newValue : 0n;
    const depreciationPercent = oldValue > 0n ? (Number(depreciation) / Number(oldValue)) * 100 : 0;
    console.log("折旧:", depreciationPercent.toFixed(2), "%");
    console.log("");

    // ==================== 场景7: 查询投资人收益情况 ====================
    console.log("💎 场景7: 投资人收益情况");
    console.log("------------------------------------------");

    console.log("投资人1:", investor1.address);
    console.log("  投资金额:", ethers.formatUnits(investment1, 6), "USDC");
    console.log("  投资占比:", (Number(investment1) / Number(equipment.currentValue) * 100).toFixed(2), "%");

    console.log("投资人2:", investor2.address);
    console.log("  投资金额:", ethers.formatUnits(investment2, 6), "USDC");
    console.log("  投资占比:", (Number(investment2) / Number(equipment.currentValue) * 100).toFixed(2), "%");

    console.log("");

    // ==================== 场景8: 查询设备维修历史 ====================
    console.log("📋 场景8: 设备维修历史");
    console.log("------------------------------------------");

    const maintenanceHistory = await equipmentNFT.getMaintenanceRecords(equipmentId);

    console.log("维修次数:", maintenanceHistory.length);
    console.log("总维修成本:", ethers.formatUnits(equipment.totalMaintenanceCost, 6), "USDC");

    for (let i = 0; i < maintenanceHistory.length; i++) {
        const record = maintenanceHistory[i];
        console.log(`\n维修记录 ${i + 1}:`);
        console.log("  成本:", ethers.formatUnits(record.cost, 6), "USDC");
        console.log("  描述:", record.description);
        console.log("  服务商:", record.serviceProvider);
        console.log(
            "  时间:",
            new Date(Number(record.timestamp) * 1000).toLocaleString()
        );
    }

    console.log("");

    // ==================== 最终统计 ====================
    console.log("📊 最终统计数据");
    console.log("==========================================");

    const [totalEquipments, totalInvestment, totalRentalIncome, totalMaintenanceCost] = await equipmentNFT.getStatistics();
    console.log("平台总设备数:", totalEquipments.toString());
    console.log("总投资额:", ethers.formatUnits(totalInvestment, 6), "USDC");
    console.log("总租金收入:", ethers.formatUnits(totalRentalIncome, 6), "USDC");
    console.log("总维修成本:", ethers.formatUnits(totalMaintenanceCost, 6), "USDC");

    console.log("\n✨ 完整流程演示结束!");
}

completeFlowDemo()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
