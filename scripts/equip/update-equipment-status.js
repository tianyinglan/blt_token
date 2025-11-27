// ============================================
// 更新设备状态脚本
// ============================================

const { ethers } = require("hardhat");

async function updateEquipmentStatus() {
    console.log("🔧 更新设备状态\n");

    const [deployer] = await ethers.getSigners();
    const EQUIPMENT_NFT_ADDRESS = process.env.EQUIPMENT_NFT_ADDRESS;

    if (!EQUIPMENT_NFT_ADDRESS) {
        console.error("❌ 请设置 EQUIPMENT_NFT_ADDRESS 环境变量");
        return;
    }

    const equipmentNFT = await ethers.getContractAt("EquipmentNFT", EQUIPMENT_NFT_ADDRESS);

    // 检查设备2的状态
    const equipmentId = 2;
    let equipment = await equipmentNFT.getEquipment(equipmentId);
    console.log("设备2当前状态:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][equipment.status]);

    // 将设备状态从PENDING更新为FUNDED
    console.log("更新设备状态为FUNDED...");
    const tx1 = await equipmentNFT.updateEquipmentStatus(equipmentId, 1); // FUNDED = 1
    await tx1.wait();
    console.log("✅ 设备状态已更新为FUNDED");

    // 将设备状态从FUNDED更新为PURCHASED
    console.log("更新设备状态为PURCHASED...");
    const tx2 = await equipmentNFT.updateEquipmentStatus(equipmentId, 2); // PURCHASED = 2
    await tx2.wait();
    console.log("✅ 设备状态已更新为PURCHASED");

    // 验证最终状态
    equipment = await equipmentNFT.getEquipment(equipmentId);
    console.log("设备2最终状态:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][equipment.status]);
    console.log("✅ 设备状态更新完成!");
}

updateEquipmentStatus()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
