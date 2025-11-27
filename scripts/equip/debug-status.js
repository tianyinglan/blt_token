const { ethers } = require("hardhat");

async function debugStatus() {
    console.log("🔍 调试设备状态\n");

    const EQUIPMENT_NFT_ADDRESS = process.env.EQUIPMENT_NFT_ADDRESS;
    if (!EQUIPMENT_NFT_ADDRESS) {
        throw new Error("EQUIPMENT_NFT_ADDRESS 环境变量未设置");
    }

    const equipmentNFT = await ethers.getContractAt(
        "EquipmentNFT",
        EQUIPMENT_NFT_ADDRESS
    );

    // 检查设备1的状态
    const equipmentId = 1;
    console.log("检查设备ID:", equipmentId);

    try {
        const equipment = await equipmentNFT.getEquipment(equipmentId);
        console.log("设备信息:");
        console.log("  名称:", equipment.name);
        console.log("  状态:", equipment.status);
        console.log("  状态名称:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][equipment.status]);
        console.log("  当前所有者:", equipment.currentOwner);
        console.log("  总投资:", ethers.formatUnits(equipment.totalInvestment, 6), "USDC");
        console.log("  创建时间:", new Date(Number(equipment.createdAt) * 1000).toLocaleString());
        console.log("  更新时间:", new Date(Number(equipment.updatedAt) * 1000).toLocaleString());
    } catch (error) {
        console.log("❌ 获取设备信息失败:", error.message);
    }

    // 检查当前地址的权限
    const signers = await ethers.getSigners();
    const deployer = signers[0];

    const OPERATOR_ROLE = await equipmentNFT.OPERATOR_ROLE();
    const hasOperatorRole = await equipmentNFT.hasRole(OPERATOR_ROLE, deployer.address);
    console.log("\n权限检查:");
    console.log("  当前地址:", deployer.address);
    console.log("  是否有OPERATOR_ROLE:", hasOperatorRole);

    // 尝试直接调用updateEquipmentStatus
    console.log("\n尝试状态转换:");
    console.log("当前状态 -> FUNDED (1)");

    try {
        const tx = await equipmentNFT.updateEquipmentStatus(equipmentId, 1);
        console.log("✅ 状态更新交易已发送:", tx.hash);
        await tx.wait();
        console.log("✅ 状态更新交易已确认");

        // 重新检查状态
        const updatedEquipment = await equipmentNFT.getEquipment(equipmentId);
        console.log("更新后状态:", updatedEquipment.status);
        console.log("更新后状态名称:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][updatedEquipment.status]);

    } catch (error) {
        console.log("❌ 状态更新失败:", error.message);

        // 尝试解析错误
        if (error.message.includes("Equipment not available for rental")) {
            console.log("💡 提示: 设备不可用于租赁，可能需要先设置正确的状态");
        } else if (error.message.includes("AccessControl")) {
            console.log("💡 提示: 权限不足，需要OPERATOR_ROLE");
        } else if (error.message.includes("Equipment does not exist")) {
            console.log("💡 提示: 设备不存在");
        }
    }
}

debugStatus()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
