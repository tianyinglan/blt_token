import hre from "hardhat";
import { configVariable } from "hardhat/config";

async function main() {
    console.log("🚀 开始快速部署 USDRWA 项目...\n");

    // 检查环境变量
    const requiredEnvs = [
        'USDC_ADDRESS',
        'PLATFORM_PRIVATE_ACCOUNT',
        'PUBLIC_ACCOUNT',
        'PLATFORM_PUBLIC_ACCOUNT',
        'PLATFORM_PRIVATE_ACCOUNT',
        'YIELD_ACCOUNT',
        'MAINTENANCE_ACCOUNT',
        'DEPRECIATION_ACCOUNT'
    ];

    console.log("📋 检查环境变量...");
    for (const env of requiredEnvs) {
        if (!process.env[env]) {
            console.error(`❌ 缺少必需的环境变量: ${env}`);
            console.error("请检查 .env 文件配置");
            process.exit(1);
        }
    }
    console.log("✅ 环境变量检查通过\n");

    // 获取部署者信息
    const [deployer] = await hre.ethers.getSigners();
    console.log(`👤 部署者地址: ${deployer.address}`);

    // 检查余额
    const balance = await hre.ethers.provider.getBalance(deployer.address);
    console.log(`💰 账户余额: ${hre.ethers.formatEther(balance)} MATIC`);

    if (balance < hre.ethers.parseEther("0.1")) {
        console.warn("⚠️  警告: 账户余额较低，可能无法完成部署");
    }
    console.log();

    // 选择部署方式
    const network = hre.network.name;
    console.log(`🌐 当前网络: ${network}`);

    if (network === 'hardhat' || network === 'localhost') {
        console.log("🔧 本地网络部署");
    } else if (network === 'amoy') {
        console.log("🧪 测试网部署 (Amoy)");
    } else if (network === 'polygon') {
        console.log("🏭 主网部署 (Polygon)");
    }

    console.log("\n📦 开始部署所有合约...");

    try {
        // 运行完整部署脚本
        await hre.run("run", { script: "scripts/deploy-all.ts" });

        console.log("\n🎉 部署完成！");
        console.log("📁 合约地址已保存到 deployments/ 目录");
        console.log("📖 查看 DEPLOYMENT_GUIDE.md 了解后续配置");

    } catch (error) {
        console.error("\n❌ 部署失败:");
        console.error(error);
        process.exit(1);
    }
}

main().catch((error) => {
    console.error("💥 部署脚本执行失败:");
    console.error(error);
    process.exitCode = 1;
});
