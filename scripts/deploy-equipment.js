const { ethers, upgrades } = require("hardhat");
const fs = require("fs");

async function main() {
    console.log("🚀 部署更新后的 EquipmentNFT 合约...\n");

    const [deployer] = await ethers.getSigners();
    console.log("部署者地址:", deployer.address);
    console.log("部署者余额:", ethers.formatEther(await deployer.provider.getBalance(deployer.address)), "ETH\n");

    // 部署 EquipmentNFT
    console.log("📦 部署 EquipmentNFT...");
    const EquipmentNFT = await ethers.getContractFactory("EquipmentNFT");

    const equipmentNFT = await upgrades.deployProxy(
        EquipmentNFT,
        ["EquipmentNFT", "EQP", deployer.address],
        {
            initializer: "initialize",
            kind: "uups"
        }
    );

    await equipmentNFT.waitForDeployment();
    const equipmentNFTAddress = await equipmentNFT.getAddress();

    console.log("✅ EquipmentNFT 部署成功!");
    console.log("代理地址:", equipmentNFTAddress);
    console.log("实现地址:", await upgrades.erc1967.getImplementationAddress(equipmentNFTAddress));

    // 设置角色
    console.log("\n🔐 设置角色...");
    const MINTER_ROLE = await equipmentNFT.MINTER_ROLE();
    const OPERATOR_ROLE = await equipmentNFT.OPERATOR_ROLE();
    const APPRAISER_ROLE = await equipmentNFT.APPRAISER_ROLE();

    await equipmentNFT.grantRole(MINTER_ROLE, deployer.address);
    await equipmentNFT.grantRole(OPERATOR_ROLE, deployer.address);
    await equipmentNFT.grantRole(APPRAISER_ROLE, deployer.address);

    console.log("✅ 角色设置完成");

    // 创建测试设备
    console.log("\n🏗️ 创建测试设备...");

    const tx1 = await equipmentNFT.createEquipment(
        deployer.address, // to
        "测试挖掘机", // name
        "建筑设备", // category
        "CAT320", // model
        "卡特彼勒", // manufacturer
        "100000000000", // purchasePrice (100,000 USDC with 6 decimals)
        "https://example.com/metadata/1" // metadataURI
    );
    await tx1.wait();

    const tx2 = await equipmentNFT.createEquipment(
        deployer.address, // to
        "测试起重机", // name
        "建筑设备", // category
        "LTM1200", // model
        "利勃海尔", // manufacturer
        "200000000000", // purchasePrice (200,000 USDC with 6 decimals)
        "https://example.com/metadata/2" // metadataURI
    );
    await tx2.wait();

    console.log("✅ 测试设备创建完成");

    // 更新设备状态为 PURCHASED
    console.log("\n🔄 更新设备状态...");

    await equipmentNFT.updateEquipmentStatus(1, 2); // PENDING -> FUNDED
    await equipmentNFT.updateEquipmentStatus(1, 3); // FUNDED -> PURCHASED

    await equipmentNFT.updateEquipmentStatus(2, 2); // PENDING -> FUNDED  
    await equipmentNFT.updateEquipmentStatus(2, 3); // FUNDED -> PURCHASED

    console.log("✅ 设备状态更新完成");

    // 保存部署信息
    const deploymentInfo = {
        network: "amoy",
        chainId: "80002",
        deployer: deployer.address,
        timestamp: new Date().toISOString(),
        contracts: {
            EquipmentNFT: {
                proxy: equipmentNFTAddress,
                implementation: await upgrades.erc1967.getImplementationAddress(equipmentNFTAddress)
            }
        }
    };

    const filename = `deployments/equipment-nft-updated-${Date.now()}.json`;
    fs.writeFileSync(filename, JSON.stringify(deploymentInfo, null, 2));

    console.log("\n📄 部署信息已保存到:", filename);
    console.log("\n✨ 部署完成!");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
