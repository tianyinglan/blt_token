import { ethers } from "hardhat";

async function main() {
    console.log("🔄 更新设备状态...\n");

    const [deployer] = await ethers.getSigners();
    console.log("操作账户:", deployer.address);

    // 合约地址
    const EQUIPMENT_NFT_ADDRESS = "0x72Fb146a034aE9f35De65e79183bDd72C0Af11A8";

    const equipmentNFT = await ethers.getContractAt("EquipmentNFT", EQUIPMENT_NFT_ADDRESS);

    // 更新设备状态为 PURCHASED
    console.log("📦 更新设备状态为 PURCHASED...");
    const PURCHASED_STATUS = 2; // PURCHASED = 2

    try {
        const tx = await equipmentNFT.updateEquipmentStatus(1, PURCHASED_STATUS);
        await tx.wait();
        console.log("✅ 设备状态已更新为 PURCHASED");
    } catch (error) {
        console.error("❌ 更新设备状态失败:", error);
        return;
    }

    // 验证更新
    console.log("\n🔍 验证更新...");
    try {
        const details = await equipmentNFT.getEquipmentDetails(1);
        const statusMap = ["PENDING", "FUNDED", "PURCHASED", "RENTED", "MAINTENANCE", "RETIRED"];
        console.log("设备状态:", statusMap[Number(details.status)]);
        console.log("设备名称:", details.name);
        console.log("公司所有者:", details.companyOwner);

        if (details.status.toString() === "2") {
            console.log("✅ 设备状态更新成功，现在可以创建租赁");
        } else {
            console.log("❌ 设备状态更新失败");
        }
    } catch (error) {
        console.error("❌ 验证更新失败:", error);
    }

    console.log("\n✨ 设备状态更新完成!");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
