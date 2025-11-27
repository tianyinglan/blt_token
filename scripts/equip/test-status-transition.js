const { ethers } = require("hardhat");

async function main() {
    console.log("🔍 测试设备状态转换");
    console.log("==========================================");

    // 获取签名者
    const [deployer] = await ethers.getSigners();
    console.log("使用签名者:", deployer.address);

    // 合约地址
    const equipmentNFTAddress = "0x11099f11ABD869bf44d8BceC33a4f22fEd9BB277";

    // 获取合约实例
    const EquipmentNFT = await ethers.getContractFactory("EquipmentNFT");
    const equipmentNFT = EquipmentNFT.attach(equipmentNFTAddress);

    const equipmentId = 1;

    // 检查当前状态
    let equipment = await equipmentNFT.getEquipment(equipmentId);
    console.log("当前设备状态:", equipment.status.toString());
    console.log("状态名称:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][equipment.status]);

    // 如果当前不是MAINTENANCE状态，先设置为MAINTENANCE
    if (equipment.status != 4) {
        console.log("设置设备为MAINTENANCE状态...");
        const tx1 = await equipmentNFT.updateEquipmentStatus(equipmentId, 4);
        await tx1.wait();
        console.log("✅ 设备已设置为MAINTENANCE状态");
    }

    // 验证状态
    equipment = await equipmentNFT.getEquipment(equipmentId);
    console.log("当前状态:", equipment.status.toString());
    console.log("状态名称:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][equipment.status]);

    // 尝试从MAINTENANCE转换到FUNDED
    console.log("\n尝试从MAINTENANCE转换到FUNDED...");
    try {
        const tx2 = await equipmentNFT.updateEquipmentStatus(equipmentId, 1); // FUNDED = 1
        console.log("交易哈希:", tx2.hash);

        const receipt = await tx2.wait();
        console.log("交易确认，区块号:", receipt.blockNumber);
        console.log("Gas使用量:", receipt.gasUsed.toString());

        // 验证状态更新
        equipment = await equipmentNFT.getEquipment(equipmentId);
        console.log("更新后状态:", equipment.status.toString());
        console.log("状态名称:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][equipment.status]);
        console.log("✅ 状态转换成功！");

    } catch (error) {
        console.error("❌ 状态转换失败:", error.message);
        console.error("错误代码:", error.code);
        console.error("错误详情:", error);

        // 检查是否有状态转换限制
        console.log("\n检查是否有状态转换限制...");

        // 尝试其他状态转换
        console.log("尝试转换到PURCHASED (2)...");
        try {
            const tx3 = await equipmentNFT.updateEquipmentStatus(equipmentId, 2);
            await tx3.wait();
            console.log("✅ 可以转换到PURCHASED状态");
        } catch (error3) {
            console.error("❌ 无法转换到PURCHASED状态:", error3.message);
        }

        console.log("尝试转换到RENTED (3)...");
        try {
            const tx4 = await equipmentNFT.updateEquipmentStatus(equipmentId, 3);
            await tx4.wait();
            console.log("✅ 可以转换到RENTED状态");
        } catch (error4) {
            console.error("❌ 无法转换到RENTED状态:", error4.message);
        }
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });