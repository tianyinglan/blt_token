const { ethers } = require("hardhat");

async function setupNewEquipment() {
    console.log("🏗️ 设置新的设备...\n");
    console.log("==========================================\n");

    const [deployer] = await ethers.getSigners();

    const EQUIPMENT_NFT_ADDRESS = "0x1f763b22A12567000446FD8c2c6a95999bEDBd9A";
    const LEASE_LOGIC_ADDRESS = "0xd13E425f7Df67952668f33551D626CbEFDFC5241";

    const equipmentNFT = await ethers.getContractAt("EquipmentNFT", EQUIPMENT_NFT_ADDRESS);
    const leaseLogic = await ethers.getContractAt("LeaseLogic", LEASE_LOGIC_ADDRESS);

    // 创建测试设备
    console.log("📦 创建测试设备");
    console.log("------------------------------------------");

    const tx1 = await equipmentNFT.createEquipment(
        "测试挖掘机",
        "建筑设备",
        "CAT320",
        "卡特彼勒",
        ethers.parseUnits("100000", 6), // 100,000 USDC
        ethers.parseUnits("100000", 6), // 当前价值
        "https://example.com/metadata/1"
    );
    await tx1.wait();
    console.log("✅ 设备1创建成功");

    const tx2 = await equipmentNFT.createEquipment(
        "测试起重机",
        "建筑设备",
        "LTM1200",
        "利勃海尔",
        ethers.parseUnits("200000", 6), // 200,000 USDC
        ethers.parseUnits("200000", 6), // 当前价值
        "https://example.com/metadata/2"
    );
    await tx2.wait();
    console.log("✅ 设备2创建成功");

    // 更新设备状态为 PURCHASED
    console.log("\n🔄 更新设备状态");
    console.log("------------------------------------------");

    await equipmentNFT.updateEquipmentStatus(1, 2); // PENDING -> FUNDED
    await equipmentNFT.updateEquipmentStatus(1, 3); // FUNDED -> PURCHASED
    console.log("✅ 设备1状态更新为PURCHASED");

    await equipmentNFT.updateEquipmentStatus(2, 2); // PENDING -> FUNDED  
    await equipmentNFT.updateEquipmentStatus(2, 3); // FUNDED -> PURCHASED
    console.log("✅ 设备2状态更新为PURCHASED");

    // 检查设备状态
    console.log("\n🔍 检查设备状态");
    console.log("------------------------------------------");

    const equipment1 = await equipmentNFT.getEquipment(1);
    const equipment2 = await equipmentNFT.getEquipment(2);

    console.log("设备1状态:", equipment1.status.toString(), "(3=PURCHASED)");
    console.log("设备2状态:", equipment2.status.toString(), "(3=PURCHASED)");

    console.log("\n✨ 设备设置完成!");
    console.log("EquipmentNFT地址:", EQUIPMENT_NFT_ADDRESS);
    console.log("LeaseLogic地址:", LEASE_LOGIC_ADDRESS);
}

setupNewEquipment()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
