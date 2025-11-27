const { ethers } = require("hardhat");

async function checkEquipmentStatus() {
    console.log("🔍 检查设备状态\n");

    const EQUIPMENT_NFT_ADDRESS = process.env.EQUIPMENT_NFT_ADDRESS;

    if (!EQUIPMENT_NFT_ADDRESS) {
        console.error("❌ 请设置 EQUIPMENT_NFT_ADDRESS 环境变量");
        return;
    }

    const equipmentNFT = await ethers.getContractAt(
        "EquipmentNFT",
        EQUIPMENT_NFT_ADDRESS
    );

    try {
        // 检查设备总数
        const totalSupply = await equipmentNFT.totalSupply();
        console.log("📊 设备总数:", totalSupply.toString());

        if (totalSupply > 0) {
            console.log("\n📋 设备列表:");
            for (let i = 1; i <= totalSupply; i++) {
                try {
                    const equipment = await equipmentNFT.getEquipment(i);
                    console.log(`\n设备 ID: ${i}`);
                    console.log(`  名称: ${equipment.name}`);
                    console.log(`  类别: ${equipment.category}`);
                    console.log(`  状态: ${["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"][equipment.status]}`);
                    console.log(`  购买价格: ${ethers.formatUnits(equipment.purchasePrice, 6)} USDC`);
                    console.log(`  当前价值: ${ethers.formatUnits(equipment.currentValue, 6)} USDC`);
                    console.log(`  总投资: ${ethers.formatUnits(equipment.totalInvestment, 6)} USDC`);
                } catch (error) {
                    console.log(`设备 ID ${i}: 不存在或无法访问`);
                }
            }
        } else {
            console.log("❌ 没有找到任何设备");
        }
    } catch (error) {
        console.error("❌ 检查设备状态时出错:", error.message);
    }
}

checkEquipmentStatus()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
