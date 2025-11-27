const { ethers, upgrades } = require("hardhat");

async function main() {
    console.log("🔍 检查设备状态...\n");

    const [deployer] = await ethers.getSigners();
    console.log("操作账户:", deployer.address);

    // 合约地址
    const EQUIPMENT_NFT_ADDRESS = "0x72Fb146a034aE9f35De65e79183bDd72C0Af11A8";

    const equipmentNFT = await ethers.getContractAt("EquipmentNFT", EQUIPMENT_NFT_ADDRESS);

    // 检查设备状态
    console.log("📦 检查设备状态...");
    try {
        const details = await equipmentNFT.getEquipmentDetails(1);
        console.log("设备详情:");
        console.log("- 名称:", details.name);
        console.log("- 状态:", details.status.toString());
        console.log("- 公司所有者:", details.companyOwner);
        console.log("- 总价值:", ethers.formatUnits(details.totalValue, 6), "USDC");
        console.log("- 年租金:", ethers.formatUnits(details.annualRent, 6), "USDC");

        // 状态映射
        const statusMap = ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"];
        console.log("- 状态名称:", statusMap[Number(details.status)]);

        // 检查是否需要更新状态
        if (details.status.toString() !== "2") { // 2 = PURCHASED
            console.log("\n⚠️ 设备状态不是 PURCHASED，需要更新状态");
            console.log("当前状态:", statusMap[Number(details.status)]);
            console.log("需要状态: PURCHASED");
        } else {
            console.log("\n✅ 设备状态正确，可以创建租赁");
        }

    } catch (error) {
        console.error("❌ 检查设备状态失败:", error);
    }

    console.log("\n✨ 检查完成!");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
