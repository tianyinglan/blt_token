const { ethers } = require("hardhat");

async function setupPermissions() {
    console.log("🔐 设置设备NFT权限\n");

    const signers = await ethers.getSigners();
    const deployer = signers[0];

    console.log("部署者地址:", deployer.address);

    const EQUIPMENT_NFT_ADDRESS = process.env.EQUIPMENT_NFT_ADDRESS;
    if (!EQUIPMENT_NFT_ADDRESS) {
        throw new Error("EQUIPMENT_NFT_ADDRESS 环境变量未设置");
    }

    const equipmentNFT = await ethers.getContractAt(
        "EquipmentNFT",
        EQUIPMENT_NFT_ADDRESS
    );

    // 检查当前角色
    const OPERATOR_ROLE = await equipmentNFT.OPERATOR_ROLE();
    const MINTER_ROLE = await equipmentNFT.MINTER_ROLE();
    const APPRAISER_ROLE = await equipmentNFT.APPRAISER_ROLE();
    const DEFAULT_ADMIN_ROLE = await equipmentNFT.DEFAULT_ADMIN_ROLE();

    console.log("角色哈希值:");
    console.log("DEFAULT_ADMIN_ROLE:", OPERATOR_ROLE);
    console.log("OPERATOR_ROLE:", OPERATOR_ROLE);
    console.log("MINTER_ROLE:", MINTER_ROLE);
    console.log("APPRAISER_ROLE:", APPRAISER_ROLE);

    // 检查当前地址是否有管理员权限
    const hasAdminRole = await equipmentNFT.hasRole(DEFAULT_ADMIN_ROLE, deployer.address);
    console.log("\n当前地址是否有管理员权限:", hasAdminRole);

    if (hasAdminRole) {
        console.log("✅ 当前地址有管理员权限，可以授予其他角色");

        // 授予OPERATOR_ROLE
        const hasOperatorRole = await equipmentNFT.hasRole(OPERATOR_ROLE, deployer.address);
        console.log("当前地址是否有OPERATOR_ROLE:", hasOperatorRole);

        if (!hasOperatorRole) {
            console.log("授予OPERATOR_ROLE...");
            const tx = await equipmentNFT.grantRole(OPERATOR_ROLE, deployer.address);
            await tx.wait();
            console.log("✅ OPERATOR_ROLE已授予");
        } else {
            console.log("✅ 已有OPERATOR_ROLE权限");
        }

        // 授予MINTER_ROLE
        const hasMinterRole = await equipmentNFT.hasRole(MINTER_ROLE, deployer.address);
        console.log("当前地址是否有MINTER_ROLE:", hasMinterRole);

        if (!hasMinterRole) {
            console.log("授予MINTER_ROLE...");
            const tx = await equipmentNFT.grantRole(MINTER_ROLE, deployer.address);
            await tx.wait();
            console.log("✅ MINTER_ROLE已授予");
        } else {
            console.log("✅ 已有MINTER_ROLE权限");
        }

        // 授予APPRAISER_ROLE
        const hasAppraiserRole = await equipmentNFT.hasRole(APPRAISER_ROLE, deployer.address);
        console.log("当前地址是否有APPRAISER_ROLE:", hasAppraiserRole);

        if (!hasAppraiserRole) {
            console.log("授予APPRAISER_ROLE...");
            const tx = await equipmentNFT.grantRole(APPRAISER_ROLE, deployer.address);
            await tx.wait();
            console.log("✅ APPRAISER_ROLE已授予");
        } else {
            console.log("✅ 已有APPRAISER_ROLE权限");
        }

    } else {
        console.log("❌ 当前地址没有管理员权限，无法授予其他角色");
        console.log("需要管理员地址来授予权限");
    }

    console.log("\n✨ 权限设置完成!");
}

setupPermissions()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
