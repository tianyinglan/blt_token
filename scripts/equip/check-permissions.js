const { ethers } = require("hardhat");

async function checkPermissions() {
    console.log("🔐 检查设备NFT权限\n");

    const signers = await ethers.getSigners();
    const deployer = signers[0];

    console.log("当前地址:", deployer.address);

    const EQUIPMENT_NFT_ADDRESS = "0x11099f11ABD869bf44d8BceC33a4f22fEd9BB277";
    console.log("EquipmentNFT合约地址:", EQUIPMENT_NFT_ADDRESS);

    const equipmentNFT = await ethers.getContractAt(
        "EquipmentNFT",
        EQUIPMENT_NFT_ADDRESS
    );

    // 获取角色哈希值
    const DEFAULT_ADMIN_ROLE = await equipmentNFT.DEFAULT_ADMIN_ROLE();
    const OPERATOR_ROLE = await equipmentNFT.OPERATOR_ROLE();
    const MINTER_ROLE = await equipmentNFT.MINTER_ROLE();
    const APPRAISER_ROLE = await equipmentNFT.APPRAISER_ROLE();

    console.log("\n角色哈希值:");
    console.log("DEFAULT_ADMIN_ROLE:", DEFAULT_ADMIN_ROLE);
    console.log("OPERATOR_ROLE:", OPERATOR_ROLE);
    console.log("MINTER_ROLE:", MINTER_ROLE);
    console.log("APPRAISER_ROLE:", APPRAISER_ROLE);

    // 检查当前地址的角色权限
    const hasAdminRole = await equipmentNFT.hasRole(DEFAULT_ADMIN_ROLE, deployer.address);
    const hasOperatorRole = await equipmentNFT.hasRole(OPERATOR_ROLE, deployer.address);
    const hasMinterRole = await equipmentNFT.hasRole(MINTER_ROLE, deployer.address);
    const hasAppraiserRole = await equipmentNFT.hasRole(APPRAISER_ROLE, deployer.address);

    console.log("\n当前地址权限:");
    console.log("DEFAULT_ADMIN_ROLE:", hasAdminRole);
    console.log("OPERATOR_ROLE:", hasOperatorRole);
    console.log("MINTER_ROLE:", hasMinterRole);
    console.log("APPRAISER_ROLE:", hasAppraiserRole);

    // 检查设备状态
    console.log("\n设备状态检查:");
    try {
        const equipment = await equipmentNFT.getEquipment(1);
        console.log("设备1状态:", equipment.status);
        console.log("设备1名称:", equipment.name);
    } catch (error) {
        console.log("获取设备信息失败:", error.message);
    }

    // 尝试直接调用状态更新函数
    console.log("\n尝试更新设备状态...");
    try {
        const tx = await equipmentNFT.updateEquipmentStatus(1, 4); // MAINTENANCE = 4
        await tx.wait();
        console.log("✅ 状态更新成功");
    } catch (error) {
        console.log("❌ 状态更新失败:", error.message);
    }
}

checkPermissions()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });