const { ethers } = require("hardhat");

async function grantOperatorRole() {
    console.log("🔐 授予操作员权限...\n");

    const [deployer] = await ethers.getSigners();
    const EQUIPMENT_NFT_ADDRESS = process.env.EQUIPMENT_NFT_ADDRESS;

    const equipmentNFT = await ethers.getContractAt(
        "EquipmentNFT",
        EQUIPMENT_NFT_ADDRESS
    );

    // 授予操作员权限
    const OPERATOR_ROLE = await equipmentNFT.OPERATOR_ROLE();
    await equipmentNFT.grantRole(OPERATOR_ROLE, deployer.address);

    console.log("✅ 操作员权限已授予给:", deployer.address);
    console.log("✅ 现在可以更新设备状态了");
}

grantOperatorRole()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
