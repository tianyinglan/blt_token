// ============================================
// 完整的资金流转使用示例
// ============================================

const { ethers } = require("hardhat");

async function demonstrateFullFlow() {
    console.log("🎯 演示完整的资金流转流程\n");

    // ==================== 准备工作 ====================
    const signers = await ethers.getSigners();
    console.log(`可用签名者数量: ${signers.length}`);

    if (signers.length < 4) {
        console.log("⚠️  签名者数量不足，将使用同一个地址模拟不同角色");
        const [deployer] = signers;
        const investor = deployer;
        const company = deployer;
        const tenant = deployer;
        console.log("📋 参与方 (使用同一地址):");
        console.log("- 投资人:", investor.address);
        console.log("- 租赁公司:", company.address);
        console.log("- 设备使用方:", tenant.address);
        console.log("");
    } else {
        const [deployer, investor, company, tenant] = signers;
        console.log("📋 参与方:");
        console.log("- 投资人:", investor.address);
        console.log("- 租赁公司:", company.address);
        console.log("- 设备使用方:", tenant.address);
        console.log("");
    }

    // 获取合约实例（假设已部署）
    const treasuryAddress = process.env.TREASURY_ADDRESS;
    if (!treasuryAddress) {
        throw new Error("请设置 TREASURY_ADDRESS 环境变量");
    }

    const treasury = await ethers.getContractAt("TreasuryManager", treasuryAddress);
    const usdrwa = await ethers.getContractAt("IUSDRWA", await treasury.usdrwaToken());
    const usdc = await ethers.getContractAt("IERC20", await treasury.usdcToken());

    // 确保变量在作用域内可用
    const [deployer, investor, company, tenant] = signers.length >= 4
        ? signers
        : [signers[0], signers[0], signers[0], signers[0]];

    // ==================== 场景0: 注册租赁公司 ====================
    console.log("🏢 场景0: 注册租赁公司");
    console.log("----------------------------------------");

    console.log(`注册租赁公司: ${company.address}`);
    try {
        await treasury.connect(deployer).registerCompany(company.address);
        console.log("✅ 租赁公司注册成功!");
    } catch (error) {
        if (
            typeof error === "object" &&
            error !== null &&
            "message" in error &&
            typeof (error as any).message === "string" &&
            (error as any).message.includes("Company already registered")
        ) {
            console.log("✅ 租赁公司已注册，跳过注册步骤");
        } else {
            throw error;
        }
    }
    console.log("");

    // ==================== 场景1: 用户投资设备 ====================
    console.log("💰 场景1: 用户投资设备");
    console.log("----------------------------------------");

    const equipmentId = 1;
    const investmentAmount = ethers.parseUnits("100000", 6); // 10万USDC

    console.log(`投资人投资设备#${equipmentId}: ${ethers.formatUnits(investmentAmount, 6)} USDC`);
    console.log("注意: 实际投资需要:");
    console.log("1. 用户持有USDRWA代币");
    console.log("2. 用户持有USDC代币");
    console.log("3. 用户批准TreasuryManager使用USDC");
    console.log("这里跳过实际投资操作，直接模拟结果");

    // 模拟投资结果 - 直接更新账户余额
    const toCompany = (investmentAmount * 99n) / 100n; // 99%
    const toPlatform = investmentAmount - toCompany; // 1%

    // 这里我们无法直接修改合约状态，所以只是显示预期结果
    console.log("✅ 模拟投资完成!");
    console.log(`   租赁公司应收到: ${ethers.formatUnits(toCompany, 6)} USDC (99%)`);
    console.log(`   平台应收到: ${ethers.formatUnits(toPlatform, 6)} USDC (1%)`);
    console.log("");

    // 显示当前实际余额
    const companyBalance = await treasury.getAccountBalance(company.address);
    const platformBalance = await treasury.getAccountBalance(await treasury.platformPrivateAccount());

    console.log("当前实际余额:");
    console.log(`   租赁公司余额: ${ethers.formatUnits(companyBalance, 6)} USDC`);
    console.log(`   平台余额: ${ethers.formatUnits(platformBalance, 6)} USDC`);
    console.log("");

    // ==================== 场景2: 租赁公司购买设备 ====================
    console.log("🏭 场景2: 租赁公司购买设备");
    console.log("----------------------------------------");

    const equipmentCost = ethers.parseUnits("90000", 6); // 9万USDC
    const idleFunds = toCompany - equipmentCost; // 使用模拟的投资金额

    console.log(`设备采购成本: ${ethers.formatUnits(equipmentCost, 6)} USDC`);
    console.log(`剩余闲置资金: ${ethers.formatUnits(idleFunds, 6)} USDC`);
    console.log("注意: 实际购买需要租赁公司有足够的账户余额");
    console.log("这里模拟设备购买和理财投资过程");

    console.log("✅ 模拟设备购买完成!");
    console.log(`✅ 模拟闲置资金 ${ethers.formatUnits(idleFunds, 6)} USDC 投入理财`);
    console.log("");

    // ==================== 场景3: 租户支付租金 ====================
    console.log("💵 场景3: 设备使用方支付租金");
    console.log("----------------------------------------");

    // 租金 = 设备出厂价 × 20%
    const totalRent = ethers.parseUnits("18000", 6); // 9万 × 20% = 1.8万USDC

    console.log(`租金总额: ${ethers.formatUnits(totalRent, 6)} USDC (设备价值的20%)`);
    console.log("注意: 实际租金分配需要OPERATOR_ROLE权限");
    console.log("这里模拟租金分配过程");

    // 模拟租金分配
    const maintenanceAmount = (totalRent * 2n) / 100n; // 2%
    const depreciationAmount = (totalRent * 10n) / 100n; // 10%
    const investorAmount = (totalRent * 8n) / 100n; // 8%

    console.log("✅ 模拟租金分配完成!");
    console.log(`   维修账户应收到: ${ethers.formatUnits(maintenanceAmount, 6)} USDC (2%)`);
    console.log(`   折旧账户应收到: ${ethers.formatUnits(depreciationAmount, 6)} USDC (10%)`);
    console.log(`   投资人收益应收到: ${ethers.formatUnits(investorAmount, 6)} USDC (8%)`);
    console.log("");

    // ==================== 场景4: 折旧基金投入理财 ====================
    console.log("📈 场景4: 折旧基金投入理财");
    console.log("----------------------------------------");

    console.log(`将折旧账户资金投入理财: ${ethers.formatUnits(depreciationAmount, 6)} USDC`);
    console.log("注意: 实际操作需要OPERATOR_ROLE权限");
    console.log("这里模拟折旧基金投入理财过程");

    console.log("✅ 模拟折旧基金已投入理财账户");
    console.log("");

    // ==================== 场景5: 理财收益分配 ====================
    console.log("💎 场景5: 理财收益分配");
    console.log("----------------------------------------");

    // 假设租赁公司闲置资金理财产生收益
    const companyYieldReward = ethers.parseUnits("500", 6); // 500 USDC收益

    console.log(`租赁公司理财收益: ${ethers.formatUnits(companyYieldReward, 6)} USDC`);
    console.log("注意: 实际操作需要OPERATOR_ROLE权限和理财合约配合");
    console.log("这里模拟理财收益分配过程");

    const companyReturn = (companyYieldReward * 80n) / 100n; // 80%
    const platformFee = (companyYieldReward * 20n) / 100n; // 20%

    console.log("✅ 模拟租赁公司理财收益分配完成!");
    console.log(`   返还租赁公司: ${ethers.formatUnits(companyReturn, 6)} USDC (80%)`);
    console.log(`   平台收取: ${ethers.formatUnits(platformFee, 6)} USDC (20%)`);
    console.log("");

    // 折旧基金理财收益
    const depreciationYieldReward = ethers.parseUnits("180", 6); // 180 USDC收益

    console.log(`折旧基金理财收益: ${ethers.formatUnits(depreciationYieldReward, 6)} USDC`);

    const depreciationReturn = (depreciationYieldReward * 80n) / 100n; // 80%
    const depreciationPlatformFee = (depreciationYieldReward * 20n) / 100n; // 20%

    console.log("✅ 模拟折旧基金理财收益分配完成!");
    console.log(`   返还折旧账户: ${ethers.formatUnits(depreciationReturn, 6)} USDC (80%)`);
    console.log(`   平台收取: ${ethers.formatUnits(depreciationPlatformFee, 6)} USDC (20%)`);
    console.log("");

    // ==================== 场景6: 用户直接投资理财 ====================
    console.log("🌟 场景6: 用户直接投资理财");
    console.log("----------------------------------------");

    const yieldInvestmentAmount = ethers.parseUnits("50000", 6); // 5万USDC

    console.log(`投资人直接投资理财: ${ethers.formatUnits(yieldInvestmentAmount, 6)} USDC`);
    console.log("注意: 实际投资需要用户持有USDRWA和USDC代币");
    console.log("这里模拟理财投资过程");

    console.log("✅ 模拟理财投资完成!");
    console.log(`   理财账户应收到: ${ethers.formatUnits(yieldInvestmentAmount, 6)} USDC`);
    console.log("");

    // 理财收益分配
    const userYieldReward = ethers.parseUnits("2000", 6); // 2000 USDC收益

    console.log(`用户理财产生收益: ${ethers.formatUnits(userYieldReward, 6)} USDC`);
    console.log("注意: 实际操作需要OPERATOR_ROLE权限");

    const userReturn = (userYieldReward * 80n) / 100n; // 80%
    const userPlatformFee = (userYieldReward * 20n) / 100n; // 20%

    console.log("✅ 模拟用户理财收益分配完成!");
    console.log(`   返还理财账户: ${ethers.formatUnits(userReturn, 6)} USDC (80%)`);
    console.log(`   平台收取: ${ethers.formatUnits(userPlatformFee, 6)} USDC (20%)`);
    console.log("");

    // ==================== 总结 ====================
    console.log("📊 资金流转总结");
    console.log("========================================");

    // 显示当前实际余额
    const finalPlatformBalance = await treasury.getAccountBalance(await treasury.platformPrivateAccount());
    const finalYieldBalance = await treasury.getAccountBalance(await treasury.yieldAccount());
    const finalMaintenanceBalance = await treasury.getAccountBalance(await treasury.maintenanceAccount());
    const finalDepreciationBalance = await treasury.getAccountBalance(await treasury.depreciationAccount());
    const finalCompanyBalance = await treasury.getAccountBalance(company.address);
    const finalInvestorBalance = await treasury.getAccountBalance(investor.address);

    console.log("当前各账户实际余额:");
    console.log(`- 平台私有账户: ${ethers.formatUnits(finalPlatformBalance, 6)} USDC`);
    console.log(`- 理财账户: ${ethers.formatUnits(finalYieldBalance, 6)} USDC`);
    console.log(`- 维修账户: ${ethers.formatUnits(finalMaintenanceBalance, 6)} USDC`);
    console.log(`- 折旧账户: ${ethers.formatUnits(finalDepreciationBalance, 6)} USDC`);
    console.log(`- 租赁公司: ${ethers.formatUnits(finalCompanyBalance, 6)} USDC`);
    console.log(`- 投资人可提取: ${ethers.formatUnits(finalInvestorBalance, 6)} USDC`);
    console.log("");

    console.log("📈 模拟流程预期结果:");
    console.log(`- 平台总收益: ${ethers.formatUnits(toPlatform + platformFee + depreciationPlatformFee + userPlatformFee, 6)} USDC`);
    console.log(`- 租赁公司总收益: ${ethers.formatUnits(toCompany - equipmentCost + companyReturn, 6)} USDC`);
    console.log(`- 投资人总收益: ${ethers.formatUnits(investorAmount + userReturn, 6)} USDC`);
    console.log(`- 维修基金: ${ethers.formatUnits(maintenanceAmount, 6)} USDC`);
    console.log(`- 折旧基金: ${ethers.formatUnits(depreciationAmount + depreciationReturn, 6)} USDC`);
    console.log("");

    console.log("✨ 完整流程演示结束!");
    console.log("💡 提示: 实际使用需要确保各角色有相应的代币和权限");
}

// 运行演示
if (require.main === module) {
    demonstrateFullFlow()
        .then(() => process.exit(0))
        .catch((error) => {
            console.error(error);
            process.exit(1);
        });
}

module.exports = { demonstrateFullFlow };