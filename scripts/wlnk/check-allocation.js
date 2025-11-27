const { ethers } = require("hardhat");

async function checkAllocation() {
    console.log("🔍 检查当前分配情况...\n");

    const WLNK_TOKEN_ADDRESS = process.env.WLNK_TOKEN_ADDRESS;
    if (!WLNK_TOKEN_ADDRESS) {
        console.error("❌ 请在 .env 中设置 WLNK_TOKEN_ADDRESS");
        process.exit(1);
    }

    const wlnkToken = await ethers.getContractAt("WLNKToken", WLNK_TOKEN_ADDRESS);

    // 获取分配限制
    const TEAM_ALLOCATION = await wlnkToken.TEAM_ALLOCATION();
    const INVESTOR_ALLOCATION = await wlnkToken.INVESTOR_ALLOCATION();
    const ECOSYSTEM_ALLOCATION = await wlnkToken.ECOSYSTEM_ALLOCATION();

    console.log("📊 分配限制:");
    console.log(`团队分配: ${ethers.formatEther(TEAM_ALLOCATION)} WLNK`);
    console.log(`投资者分配: ${ethers.formatEther(INVESTOR_ALLOCATION)} WLNK`);
    console.log(`生态系统分配: ${ethers.formatEther(ECOSYSTEM_ALLOCATION)} WLNK\n`);

    // 获取当前已铸造数量
    const allocationTracker = await wlnkToken.allocationTracker();
    console.log("📈 当前已铸造:");
    console.log(`团队已铸造: ${ethers.formatEther(allocationTracker.teamMinted)} WLNK`);
    console.log(`投资者已铸造: ${ethers.formatEther(allocationTracker.investorMinted)} WLNK`);
    console.log(`生态系统已铸造: ${ethers.formatEther(allocationTracker.ecosystemMinted)} WLNK\n`);

    // 计算剩余分配
    const remainingTeam = TEAM_ALLOCATION - allocationTracker.teamMinted;
    const remainingInvestor = INVESTOR_ALLOCATION - allocationTracker.investorMinted;
    const remainingEcosystem = ECOSYSTEM_ALLOCATION - allocationTracker.ecosystemMinted;

    console.log("📉 剩余分配:");
    console.log(`团队剩余: ${ethers.formatEther(remainingTeam)} WLNK`);
    console.log(`投资者剩余: ${ethers.formatEther(remainingInvestor)} WLNK`);
    console.log(`生态系统剩余: ${ethers.formatEther(remainingEcosystem)} WLNK\n`);

    // 检查是否超限
    if (remainingTeam < 0) {
        console.log("⚠️  团队分配已超限!");
    }
    if (remainingInvestor < 0) {
        console.log("⚠️  投资者分配已超限!");
    }
    if (remainingEcosystem < 0) {
        console.log("⚠️  生态系统分配已超限!");
    }

    // 获取总供应量
    const totalSupply = await wlnkToken.totalSupply();
    console.log(`\n💰 总供应量: ${ethers.formatEther(totalSupply)} WLNK`);

    // 计算各分配占比
    const teamPercentage = (Number(allocationTracker.teamMinted) / Number(totalSupply)) * 100;
    const investorPercentage = (Number(allocationTracker.investorMinted) / Number(totalSupply)) * 100;
    const ecosystemPercentage = (Number(allocationTracker.ecosystemMinted) / Number(totalSupply)) * 100;

    console.log("\n📊 分配占比:");
    console.log(`团队: ${teamPercentage.toFixed(2)}%`);
    console.log(`投资者: ${investorPercentage.toFixed(2)}%`);
    console.log(`生态系统: ${ecosystemPercentage.toFixed(2)}%`);
}

checkAllocation()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("❌ 检查失败:", error);
        process.exit(1);
    });