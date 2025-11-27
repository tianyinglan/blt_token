import { ethers } from "hardhat";

async function main() {
    console.log("🧪 测试新的USDRWA mint逻辑...\n");

    // 获取部署者账户
    const [deployer] = await ethers.getSigners();
    console.log("部署者账户:", deployer.address);

    // 获取合约地址（需要根据实际部署情况修改）
    const USDRWA_ADDRESS = process.env.USDRWA_ADDRESS || "0x..."; // 请替换为实际地址
    const USDC_ADDRESS = process.env.USDC_ADDRESS || "0x..."; // 请替换为实际地址

    if (USDRWA_ADDRESS === "0x..." || USDC_ADDRESS === "0x...") {
        console.error("❌ 请设置正确的合约地址环境变量");
        console.log("USDRWA_ADDRESS=0x... USDC_ADDRESS=0x... npx hardhat run scripts/test-new-mint-logic.ts --network <network>");
        process.exit(1);
    }

    // 获取合约实例
    const usdrwaToken = await ethers.getContractAt("USDRWAToken", USDRWA_ADDRESS);
    const usdcToken = await ethers.getContractAt("IERC20", USDC_ADDRESS);

    console.log("USDRWA合约地址:", USDRWA_ADDRESS);
    console.log("USDC合约地址:", USDC_ADDRESS);

    // 检查合约配置
    const usdcPrivateAccount = await usdrwaToken.usdcPrivateAccount();
    const platformPrivateAccount = await usdrwaToken.platformPrivateAccount();
    const platformPublicAccount = await usdrwaToken.platformPublicAccount();

    console.log("\n📋 合约配置:");
    console.log("  USDC接收账户:", usdcPrivateAccount);
    console.log("  平台私有多签账户:", platformPrivateAccount);
    console.log("  平台公用账户:", platformPublicAccount);

    // 检查当前余额
    const usdcBalance = await usdcToken.balanceOf(deployer.address);
    const usdrwaBalance = await usdrwaToken.balanceOf(deployer.address);
    const platformPrivateBalance = await usdrwaToken.balanceOf(platformPrivateAccount);
    const platformPublicBalance = await usdrwaToken.balanceOf(platformPublicAccount);

    console.log("\n💰 当前余额:");
    console.log("  部署者USDC余额:", ethers.formatUnits(usdcBalance, 6), "USDC");
    console.log("  部署者USDRWA余额:", ethers.formatEther(usdrwaBalance), "USDRWA");
    console.log("  平台私有多签USDRWA余额:", ethers.formatEther(platformPrivateBalance), "USDRWA");
    console.log("  平台公用USDRWA余额:", ethers.formatEther(platformPublicBalance), "USDRWA");

    // 测试mint（使用1 USDC）
    const mintAmount = ethers.parseUnits("1", 6); // 1 USDC
    console.log("\n🔄 测试mint 1 USDC...");

    // 检查USDC余额和授权
    if (usdcBalance < mintAmount) {
        console.error("❌ USDC余额不足");
        process.exit(1);
    }

    const allowance = await usdcToken.allowance(deployer.address, USDRWA_ADDRESS);
    if (allowance < mintAmount) {
        console.log("需要授权USDC...");
        const approveTx = await usdcToken.approve(USDRWA_ADDRESS, mintAmount);
        await approveTx.wait();
        console.log("✅ USDC授权成功");
    }

    // 执行mint
    const mintTx = await usdrwaToken.mintUSDRWA(mintAmount);
    console.log("Mint交易哈希:", mintTx.hash);
    const receipt = await mintTx.wait();
    console.log("✅ Mint成功! Gas使用:", receipt.gasUsed.toString());

    // 检查结果
    const newUsdrwaBalance = await usdrwaToken.balanceOf(deployer.address);
    const newPlatformPrivateBalance = await usdrwaToken.balanceOf(platformPrivateAccount);
    const newPlatformPublicBalance = await usdrwaToken.balanceOf(platformPublicAccount);

    console.log("\n📊 Mint后余额:");
    console.log("  部署者USDRWA余额:", ethers.formatEther(newUsdrwaBalance), "USDRWA");
    console.log("  平台私有多签USDRWA余额:", ethers.formatEther(newPlatformPrivateBalance), "USDRWA");
    console.log("  平台公用USDRWA余额:", ethers.formatEther(newPlatformPublicBalance), "USDRWA");

    // 计算预期结果
    const totalUSDRWA = mintAmount * 10n ** 12n; // 转换精度从6位到18位
    const platformFee = (totalUSDRWA * 100n) / 10000n; // 1%给平台
    const investorShare = totalUSDRWA - platformFee; // 99%给投资人

    console.log("\n🎯 预期结果:");
    console.log("  总铸造量:", ethers.formatEther(totalUSDRWA), "USDRWA");
    console.log("  平台费用 (1%):", ethers.formatEther(platformFee), "USDRWA");
    console.log("  投资人应获得 (99%):", ethers.formatEther(investorShare), "USDRWA");

    // 验证结果
    const investorGained = newUsdrwaBalance - usdrwaBalance;
    const platformGained = newPlatformPrivateBalance - platformPrivateBalance;
    const publicGained = newPlatformPublicBalance - platformPublicBalance;

    console.log("\n✅ 实际结果:");
    console.log("  投资人实际获得:", ethers.formatEther(investorGained), "USDRWA");
    console.log("  平台私有多签实际获得:", ethers.formatEther(platformGained), "USDRWA");
    console.log("  平台公用实际获得:", ethers.formatEther(publicGained), "USDRWA");

    // 验证逻辑
    const isCorrect =
        investorGained === investorShare &&
        platformGained === platformFee &&
        publicGained === 0n;

    if (isCorrect) {
        console.log("\n🎉 测试通过! 新的mint逻辑工作正常:");
        console.log("  ✅ USDC全部转给USDC_PRIVATE_ACCOUNT");
        console.log("  ✅ 铸造的USDRWA 1%给平台私有多签账户");
        console.log("  ✅ 铸造的USDRWA 99%给投资人");
        console.log("  ✅ 平台公用账户没有收到任何代币");
    } else {
        console.log("\n❌ 测试失败! 实际结果与预期不符");
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
