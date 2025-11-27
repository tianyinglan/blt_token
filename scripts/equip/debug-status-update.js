const { ethers } = require("hardhat");

async function main() {
    console.log("🔍 调试设备状态更新问题");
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

    // 检查设备是否存在
    const equipmentId = 1;
    console.log("\n检查设备ID:", equipmentId);

    try {
        const equipment = await equipmentNFT.getEquipment(equipmentId);
        console.log("✅ 设备存在");
        console.log("设备名称:", equipment.name);
        console.log("当前状态:", equipment.status);
        console.log("状态值:", equipment.status.toString());
        console.log("设备所有者:", equipment.currentOwner);
        console.log("是否激活:", equipment.isActive);
    } catch (error) {
        console.error("❌ 设备不存在:", error.message);
        return;
    }

    // 检查权限
    console.log("\n检查权限:");
    const OPERATOR_ROLE = await equipmentNFT.OPERATOR_ROLE();
    const hasOperatorRole = await equipmentNFT.hasRole(OPERATOR_ROLE, deployer.address);
    console.log("OPERATOR_ROLE:", OPERATOR_ROLE);
    console.log("有OPERATOR_ROLE权限:", hasOperatorRole);

    // 检查合约是否暂停
    const isPaused = await equipmentNFT.paused();
    console.log("合约是否暂停:", isPaused);

    // 检查设备所有者
    const owner = await equipmentNFT.ownerOf(equipmentId);
    console.log("NFT所有者:", owner);
    console.log("调用者地址:", deployer.address);
    console.log("是否为所有者:", owner === deployer.address);

    // 尝试直接调用函数
    console.log("\n尝试更新设备状态...");
    try {
        // 先尝试获取当前状态
        const currentEquipment = await equipmentNFT.getEquipment(equipmentId);
        console.log("当前状态:", currentEquipment.status.toString());

        // 尝试更新状态为MAINTENANCE (4)
        console.log("正在更新状态为MAINTENANCE (4)...");
        const tx = await equipmentNFT.updateEquipmentStatus(equipmentId, 4);
        console.log("交易哈希:", tx.hash);

        const receipt = await tx.wait();
        console.log("交易确认，区块号:", receipt.blockNumber);
        console.log("Gas使用量:", receipt.gasUsed.toString());

        // 验证状态更新
        const updatedEquipment = await equipmentNFT.getEquipment(equipmentId);
        console.log("更新后状态:", updatedEquipment.status.toString());
        console.log("✅ 状态更新成功！");

    } catch (error) {
        console.error("❌ 状态更新失败:", error.message);
        console.error("错误代码:", error.code);
        console.error("错误详情:", error);

        // 尝试解析错误
        if (error.receipt) {
            console.log("交易收据状态:", error.receipt.status);
            console.log("Gas使用量:", error.receipt.gasUsed.toString());
        }
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });

