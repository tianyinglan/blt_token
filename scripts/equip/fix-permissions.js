const { ethers } = require("hardhat");

async function main() {
    console.log("🔧 修复合约权限设置");
    console.log("==========================================");

    // 获取签名者
    const [deployer] = await ethers.getSigners();
    console.log("使用签名者:", deployer.address);

    // 合约地址
    const equipmentNFTAddress = "0x11099f11ABD869bf44d8BceC33a4f22fEd9BB277";

    // 获取合约实例
    const EquipmentNFT = await ethers.getContractFactory("EquipmentNFT");
    const equipmentNFT = EquipmentNFT.attach(equipmentNFTAddress);

    console.log("EquipmentNFT合约地址:", equipmentNFTAddress);

    // 检查当前权限
    const OPERATOR_ROLE = await equipmentNFT.OPERATOR_ROLE();
    const APPRAISER_ROLE = await equipmentNFT.APPRAISER_ROLE();
    const MINTER_ROLE = await equipmentNFT.MINTER_ROLE();
    const DEFAULT_ADMIN_ROLE = await equipmentNFT.DEFAULT_ADMIN_ROLE();

    console.log("角色哈希值:");
    console.log("OPERATOR_ROLE:", OPERATOR_ROLE);
    console.log("APPRAISER_ROLE:", APPRAISER_ROLE);
    console.log("MINTER_ROLE:", MINTER_ROLE);
    console.log("DEFAULT_ADMIN_ROLE:", DEFAULT_ADMIN_ROLE);

    // 检查当前签名者的权限
    const hasOperatorRole = await equipmentNFT.hasRole(OPERATOR_ROLE, deployer.address);
    const hasAppraiserRole = await equipmentNFT.hasRole(APPRAISER_ROLE, deployer.address);
    const hasMinterRole = await equipmentNFT.hasRole(MINTER_ROLE, deployer.address);
    const hasAdminRole = await equipmentNFT.hasRole(DEFAULT_ADMIN_ROLE, deployer.address);

    console.log("\n当前签名者权限:");
    console.log("ADMIN_ROLE:", hasAdminRole);
    console.log("OPERATOR_ROLE:", hasOperatorRole);
    console.log("APPRAISER_ROLE:", hasAppraiserRole);
    console.log("MINTER_ROLE:", hasMinterRole);

    if (!hasAdminRole) {
        console.log("❌ 没有ADMIN权限，无法修改角色");
        return;
    }

    // 授予权限
    console.log("\n正在授予权限...");

    try {
        // 授予OPERATOR_ROLE
        if (!hasOperatorRole) {
            console.log("授予OPERATOR_ROLE...");
            const tx1 = await equipmentNFT.grantRole(OPERATOR_ROLE, deployer.address);
            await tx1.wait();
            console.log("✅ OPERATOR_ROLE已授予");
        } else {
            console.log("✅ 已有OPERATOR_ROLE权限");
        }

        // 授予APPRAISER_ROLE
        if (!hasAppraiserRole) {
            console.log("授予APPRAISER_ROLE...");
            const tx2 = await equipmentNFT.grantRole(APPRAISER_ROLE, deployer.address);
            await tx2.wait();
            console.log("✅ APPRAISER_ROLE已授予");
        } else {
            console.log("✅ 已有APPRAISER_ROLE权限");
        }

        // 授予MINTER_ROLE
        if (!hasMinterRole) {
            console.log("授予MINTER_ROLE...");
            const tx3 = await equipmentNFT.grantRole(MINTER_ROLE, deployer.address);
            await tx3.wait();
            console.log("✅ MINTER_ROLE已授予");
        } else {
            console.log("✅ 已有MINTER_ROLE权限");
        }

        console.log("\n✅ 所有权限设置完成！");

        // 验证权限
        console.log("\n验证权限设置:");
        const finalOperatorRole = await equipmentNFT.hasRole(OPERATOR_ROLE, deployer.address);
        const finalAppraiserRole = await equipmentNFT.hasRole(APPRAISER_ROLE, deployer.address);
        const finalMinterRole = await equipmentNFT.hasRole(MINTER_ROLE, deployer.address);

        console.log("OPERATOR_ROLE:", finalOperatorRole);
        console.log("APPRAISER_ROLE:", finalAppraiserRole);
        console.log("MINTER_ROLE:", finalMinterRole);

        if (finalOperatorRole && finalAppraiserRole && finalMinterRole) {
            console.log("🎉 权限修复成功！现在可以运行完整流程演示了。");
        } else {
            console.log("❌ 权限设置失败");
        }

    } catch (error) {
        console.error("❌ 权限设置失败:", error.message);
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });

