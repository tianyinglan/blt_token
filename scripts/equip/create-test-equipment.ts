const { ethers, upgrades } = require("hardhat");

async function main() {
    console.log("🏭 创建测试设备...\n");

    const [deployer] = await ethers.getSigners();
    console.log("操作账户:", deployer.address);

    // 合约地址
    const EQUIPMENT_NFT_ADDRESS = "0x72Fb146a034aE9f35De65e79183bDd72C0Af11A8";

    const equipmentNFT = await ethers.getContractAt("EquipmentNFT", EQUIPMENT_NFT_ADDRESS);

    // 创建测试设备
    console.log("📦 创建测试设备...");
    const tx = await equipmentNFT.createEquipment(
        deployer.address, // to
        "测试挖掘机", // name
        "建筑设备", // category
        "CAT320D", // model
        "卡特彼勒", // manufacturer
        ethers.parseUnits("100000", 6), // purchasePrice (100,000 USDC)
        "https://api.blt-token.com/metadata/equipment/1" // metadataURI
    );

    const receipt = await tx.wait();
    console.log("✅ 测试设备已创建");

    // 获取设备ID（从事件中获取）
    const event = receipt?.logs.find((log: any) => {
        try {
            const parsed = equipmentNFT.interface.parseLog(log);
            return parsed?.name === "EquipmentCreated";
        } catch {
            return false;
        }
    });


    if (event) {
        const parsed = equipmentNFT.interface.parseLog(event);
        const tokenId = parsed?.args.tokenId;
        console.log("设备ID:", tokenId.toString());
        console.log("设备名称:", parsed?.args.name);
        console.log("设备价值:", ethers.formatUnits(parsed?.args.purchasePrice, 6), "USDC");
    }

    // 测试 getEquipmentDetails 函数
    console.log("\n🔍 测试 getEquipmentDetails 函数...");
    try {
        const details = await equipmentNFT.getEquipmentDetails(1);
        console.log("设备详情:");
        console.log("- 名称:", details.name);
        console.log("- 分类:", details.category);
        console.log("- 总价值:", ethers.formatUnits(details.totalValue, 6), "USDC");
        console.log("- 已筹资金额:", ethers.formatUnits(details.fundedAmount, 6), "USDC");
        console.log("- 公司所有者:", details.companyOwner);
        console.log("- 状态:", details.status);
        console.log("- 年租金:", ethers.formatUnits(details.annualRent, 6), "USDC");
        console.log("- 预期APY:", details.expectedAPY.toString(), "基点");
    } catch (error) {
        console.error("❌ getEquipmentDetails 函数调用失败:", error);
    }

    console.log("\n✨ 测试设备创建完成!");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
