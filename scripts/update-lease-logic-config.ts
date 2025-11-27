import { ethers } from "hardhat";

async function main() {
    console.log("🔄 更新 LeaseLogic 合约配置...\n");

    const [deployer] = await ethers.getSigners();
    console.log("操作账户:", deployer.address);

    // 合约地址
    const LEASE_LOGIC_ADDRESS = "0xB21CC31C94e7600654915095097F64788009fef0";
    const NEW_EQUIPMENT_NFT_ADDRESS = "0x72Fb146a034aE9f35De65e79183bDd72C0Af11A8";

    const leaseLogic = await ethers.getContractAt("LeaseLogic", LEASE_LOGIC_ADDRESS);

    console.log("当前 EquipmentNFT 地址:", await leaseLogic.equipmentNFT());
    console.log("新 EquipmentNFT 地址:", NEW_EQUIPMENT_NFT_ADDRESS);

    // 更新 EquipmentNFT 地址
    console.log("\n📝 更新 EquipmentNFT 地址...");
    const tx = await leaseLogic.setEquipmentNFT(NEW_EQUIPMENT_NFT_ADDRESS);
    await tx.wait();

    console.log("✅ EquipmentNFT 地址已更新");

    // 验证更新
    console.log("\n🔍 验证更新...");
    const updatedAddress = await leaseLogic.equipmentNFT();
    console.log("更新后的地址:", updatedAddress);

    console.log("\n✨ 配置更新完成!");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
