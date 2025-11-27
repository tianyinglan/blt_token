const { ethers } = require("hardhat");

async function main() {
    console.log("🔍 调试endRental函数");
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

    // 检查设备状态
    let equipment = await equipmentNFT.getEquipment(equipmentId);
    console.log("当前设备状态:", equipment.status.toString());
    console.log("状态名称:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][equipment.status]);

    // 检查租赁信息
    const rentalInfo = await equipmentNFT.getRentalInfo(equipmentId);
    console.log("租赁信息:");
    console.log("  租户:", rentalInfo.renter);
    console.log("  开始时间:", new Date(Number(rentalInfo.startTime) * 1000).toLocaleString());
    console.log("  结束时间:", new Date(Number(rentalInfo.endTime) * 1000).toLocaleString());
    console.log("  日租金:", ethers.formatUnits(rentalInfo.dailyRate, 6), "USDC");
    console.log("  是否活跃:", rentalInfo.isActive);

    // 检查权限
    const OPERATOR_ROLE = await equipmentNFT.OPERATOR_ROLE();
    const hasOperatorRole = await equipmentNFT.hasRole(OPERATOR_ROLE, deployer.address);
    console.log("有OPERATOR_ROLE权限:", hasOperatorRole);

    // 检查合约是否暂停
    const isPaused = await equipmentNFT.paused();
    console.log("合约是否暂停:", isPaused);

    // 检查设备所有者
    const owner = await equipmentNFT.ownerOf(equipmentId);
    console.log("NFT所有者:", owner);
    console.log("调用者地址:", deployer.address);

    // 尝试调用endRental
    if (rentalInfo.isActive) {
        console.log("\n尝试调用endRental...");
        try {
            const tx = await equipmentNFT.endRental(equipmentId);
            console.log("交易哈希:", tx.hash);

            const receipt = await tx.wait();
            console.log("交易确认，区块号:", receipt.blockNumber);
            console.log("Gas使用量:", receipt.gasUsed.toString());

            // 验证租赁状态
            const updatedRentalInfo = await equipmentNFT.getRentalInfo(equipmentId);
            console.log("更新后租赁状态:", updatedRentalInfo.isActive);

            // 验证设备状态
            const updatedEquipment = await equipmentNFT.getEquipment(equipmentId);
            console.log("更新后设备状态:", updatedEquipment.status.toString());
            console.log("状态名称:", ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][updatedEquipment.status]);

            console.log("✅ endRental调用成功！");

        } catch (error) {
            console.error("❌ endRental调用失败:", error.message);
            console.error("错误代码:", error.code);
            console.error("错误详情:", error);
        }
    } else {
        console.log("没有活跃的租赁，无需调用endRental");
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });

