const { ethers } = require("hardhat");

async function debugMaintenance() {
    console.log("🔧 调试维修记录功能");
    console.log("==========================================");

    const signers = await ethers.getSigners();
    const deployer = signers[0];

    console.log("使用签名者:", deployer.address);

    const EQUIPMENT_NFT_ADDRESS = "0x11099f11ABD869bf44d8BceC33a4f22fEd9BB277";
    console.log("EquipmentNFT合约地址:", EQUIPMENT_NFT_ADDRESS);

    const equipmentNFT = await ethers.getContractAt(
        "EquipmentNFT",
        EQUIPMENT_NFT_ADDRESS
    );

    const equipmentId = 1;

    // 检查设备状态
    console.log("\n检查设备状态:");
    try {
        const equipment = await equipmentNFT.getEquipment(equipmentId);
        console.log("设备名称:", equipment.name);
        console.log("设备状态:", equipment.status);
        console.log("状态名称:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][equipment.status]);
        console.log("设备所有者:", equipment.currentOwner);
        console.log("是否激活:", equipment.isActive);
    } catch (error) {
        console.error("❌ 获取设备信息失败:", error.message);
        return;
    }

    // 检查权限
    console.log("\n检查权限:");
    const OPERATOR_ROLE = await equipmentNFT.OPERATOR_ROLE();
    const hasOperatorRole = await equipmentNFT.hasRole(OPERATOR_ROLE, deployer.address);
    console.log("OPERATOR_ROLE:", OPERATOR_ROLE);
    console.log("有OPERATOR_ROLE权限:", hasOperatorRole);

    // 检查合约是否暂停
    const isPaused = await equipmentNFT.paused();
    console.log("合约是否暂停:", isPaused);

    // 检查设备所有者
    const owner = await equipmentNFT.ownerOf(equipmentId);
    console.log("NFT所有者:", owner);
    console.log("调用者地址:", deployer.address);
    console.log("是否为所有者:", owner === deployer.address);

    // 检查设备是否存在
    console.log("\n检查设备存在性:");
    try {
        const exists = await equipmentNFT.ownerOf(equipmentId);
        console.log("设备存在，所有者:", exists);
    } catch (error) {
        console.error("❌ 设备不存在:", error.message);
        return;
    }

    // 尝试记录维修
    console.log("\n尝试记录维修...");
    const maintenanceCost = ethers.parseUnits("8000", 6);

    console.log("维修参数:");
    console.log("  设备ID:", equipmentId);
    console.log("  描述: 更换液压泵和液压油");
    console.log("  成本:", ethers.formatUnits(maintenanceCost, 6), "USDC");
    console.log("  服务商: CAT维修中心");

    try {
        // 先检查函数是否存在
        console.log("检查recordMaintenance函数是否存在...");
        const contractInterface = equipmentNFT.interface;
        const functionFragment = contractInterface.getFunction("recordMaintenance");
        console.log("函数签名:", functionFragment.format());

        // 尝试调用函数
        console.log("正在调用recordMaintenance...");
        const maintenanceTx = await equipmentNFT.recordMaintenance(
            equipmentId,
            "更换液压泵和液压油",
            maintenanceCost,
            "CAT维修中心"
        );

        console.log("交易已发送，等待确认...");
        console.log("交易哈希:", maintenanceTx.hash);

        const receipt = await maintenanceTx.wait();
        console.log("✅ 维修记录成功！");
        console.log("区块号:", receipt.blockNumber);
        console.log("Gas使用量:", receipt.gasUsed.toString());

    } catch (error) {
        console.error("❌ 记录维修失败:", error.message);
        console.log("错误代码:", error.code);
        console.log("错误详情:", error);

        // 尝试使用callStatic来模拟调用
        console.log("\n尝试使用callStatic模拟调用...");
        try {
            await equipmentNFT.recordMaintenance.staticCall(
                equipmentId,
                "更换液压泵和液压油",
                maintenanceCost,
                "CAT维修中心"
            );
            console.log("✅ callStatic调用成功，函数本身没问题");
        } catch (staticError) {
            console.error("❌ callStatic也失败:", staticError.message);
        }
    }

    // 检查维修记录
    console.log("\n检查维修记录:");
    try {
        const maintenanceRecords = await equipmentNFT.getMaintenanceRecords(equipmentId);
        console.log("维修记录数量:", maintenanceRecords.length);

        for (let i = 0; i < maintenanceRecords.length; i++) {
            const record = maintenanceRecords[i];
            console.log(`\n维修记录 ${i + 1}:`);
            console.log("  成本:", ethers.formatUnits(record.cost, 6), "USDC");
            console.log("  描述:", record.description);
            console.log("  服务商:", record.serviceProvider);
            console.log("  时间:", new Date(Number(record.timestamp) * 1000).toLocaleString());
            console.log("  是否完成:", record.isCompleted);
        }
    } catch (error) {
        console.error("❌ 获取维修记录失败:", error.message);
    }
}

debugMaintenance()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
