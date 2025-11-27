const { ethers } = require("hardhat");

async function main() {
    console.log("🔍 调试合约调用问题");
    console.log("==========================================");

    // 获取签名者
    const [signer] = await ethers.getSigners();
    console.log("签名者地址:", signer.address);

    // 获取合约实例
    const equipmentNFTAddress = "0x11099f11ABD869bf44d8BceC33a4f22fEd9BB277";
    const equipmentNFT = await ethers.getContractAt("EquipmentNFT", equipmentNFTAddress);

    console.log("合约地址:", equipmentNFTAddress);

    // 检查合约是否暂停
    const isPaused = await equipmentNFT.paused();
    console.log("合约是否暂停:", isPaused);

    // 检查权限
    const OPERATOR_ROLE = await equipmentNFT.OPERATOR_ROLE();
    const hasOperatorRole = await equipmentNFT.hasRole(OPERATOR_ROLE, signer.address);
    console.log("是否有OPERATOR_ROLE权限:", hasOperatorRole);

    // 获取设备信息
    const equipmentId = 1;
    const equipment = await equipmentNFT.getEquipment(equipmentId);
    console.log("设备状态:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][equipment.status]);

    // 获取租赁信息
    const rentalInfo = await equipmentNFT.getRentalInfo(equipmentId);
    console.log("租赁是否活跃:", rentalInfo.isActive);

    // 测试 endRental 函数
    if (rentalInfo.isActive) {
        console.log("\n测试 endRental 函数...");
        try {
            // 使用 callStatic 先验证
            console.log("使用 callStatic 验证 endRental...");
            await equipmentNFT.endRental.staticCall(equipmentId);
            console.log("✅ callStatic 验证通过");

            // 实际调用
            console.log("调用 endRental...");
            const tx = await equipmentNFT.endRental(equipmentId);
            console.log("交易哈希:", tx.hash);

            const receipt = await tx.wait();
            console.log("✅ endRental 成功");
            console.log("区块号:", receipt.blockNumber);
            console.log("Gas使用量:", receipt.gasUsed.toString());
        } catch (error) {
            console.error("❌ endRental 失败:", error.message);
            console.log("错误代码:", error.code);
            console.log("错误详情:", error);
        }
    }

    // 测试 updateEquipmentStatus 函数
    console.log("\n测试 updateEquipmentStatus 函数...");
    try {
        // 使用 callStatic 先验证
        console.log("使用 callStatic 验证 updateEquipmentStatus...");
        await equipmentNFT.updateEquipmentStatus.staticCall(equipmentId, 4); // MAINTENANCE = 4
        console.log("✅ callStatic 验证通过");

        // 实际调用
        console.log("调用 updateEquipmentStatus...");
        const tx = await equipmentNFT.updateEquipmentStatus(equipmentId, 4);
        console.log("交易哈希:", tx.hash);

        const receipt = await tx.wait();
        console.log("✅ updateEquipmentStatus 成功");
        console.log("区块号:", receipt.blockNumber);
        console.log("Gas使用量:", receipt.gasUsed.toString());
    } catch (error) {
        console.error("❌ updateEquipmentStatus 失败:", error.message);
        console.log("错误代码:", error.code);
        console.log("错误详情:", error);
    }

    // 测试 recordMaintenance 函数
    console.log("\n测试 recordMaintenance 函数...");
    try {
        const maintenanceCost = ethers.parseUnits("8000", 6);

        // 使用 callStatic 先验证
        console.log("使用 callStatic 验证 recordMaintenance...");
        await equipmentNFT.recordMaintenance.staticCall(
            equipmentId,
            "测试维修",
            maintenanceCost,
            "测试服务商"
        );
        console.log("✅ callStatic 验证通过");

        // 实际调用
        console.log("调用 recordMaintenance...");
        const tx = await equipmentNFT.recordMaintenance(
            equipmentId,
            "测试维修",
            maintenanceCost,
            "测试服务商"
        );
        console.log("交易哈希:", tx.hash);

        const receipt = await tx.wait();
        console.log("✅ recordMaintenance 成功");
        console.log("区块号:", receipt.blockNumber);
        console.log("Gas使用量:", receipt.gasUsed.toString());
    } catch (error) {
        console.error("❌ recordMaintenance 失败:", error.message);
        console.log("错误代码:", error.code);
        console.log("错误详情:", error);
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
