// scripts/deploy-treasury.js
const { ethers, upgrades } = require("hardhat");
require("dotenv").config();

async function main() {
    console.log("开始部署 TreasuryManager 合约...\n");

    // 获取部署账户
    const [deployer] = await ethers.getSigners();
    console.log("部署账户:", deployer.address);
    console.log("账户余额:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "ETH\n");

    // ==================== 从环境变量读取配置 ====================
    const config = {
        // 代币合约地址
        usdrwaToken: process.env.USDRWA_TOKEN_ADDRESS,
        equipmentNFT: process.env.EQUIPMENT_NFT_ADDRESS,

        // 平台账户地址
        platformPrivateAccount: process.env.PLATFORM_PRIVATE_ACCOUNT,
        maintenanceAccount: process.env.MAINTENANCE_ACCOUNT,
        depreciationAccount: process.env.DEPRECIATION_ACCOUNT,
        yieldAccount: process.env.YIELD_ACCOUNT
    };

    // 验证配置
    console.log("部署配置:");
    console.log("- USDRWA Token:", config.usdrwaToken);
    console.log("- Equipment NFT:", config.equipmentNFT);
    console.log("- Platform Account:", config.platformPrivateAccount);
    console.log("- Maintenance Account:", config.maintenanceAccount);
    console.log("- Depreciation Account:", config.depreciationAccount);
    console.log("- Yield Account:", config.yieldAccount);
    console.log("");

    // ==================== 部署合约 ====================
    console.log("正在部署 TreasuryManager 实现合约...");

    const TreasuryManager = await ethers.getContractFactory("TreasuryManager");

    // 使用 OpenZeppelin 的 upgrades 插件部署可升级合约
    const treasury = await upgrades.deployProxy(
        TreasuryManager,
        [
            config.usdrwaToken,
            config.equipmentNFT,
            config.platformPrivateAccount,
            config.maintenanceAccount,
            config.depreciationAccount,
            config.yieldAccount
        ],
        {
            initializer: "initialize",
            kind: "uups"
        }
    );

    await treasury.waitForDeployment();
    const treasuryAddress = await treasury.getAddress();

    console.log("\n✅ 部署成功!");
    console.log("==================== 部署信息 ====================");
    console.log("TreasuryManager 代理地址:", treasuryAddress);

    // 获取实现合约地址
    const implementationAddress = await upgrades.erc1967.getImplementationAddress(treasuryAddress);
    console.log("TreasuryManager 实现地址:", implementationAddress);

    const adminAddress = await upgrades.erc1967.getAdminAddress(treasuryAddress);
    console.log("ProxyAdmin 地址:", adminAddress);
    console.log("================================================\n");

    // ==================== 验证部署 ====================
    console.log("正在验证合约配置...");

    const usdrwaAddress = await treasury.usdrwaToken();
    const nftAddress = await treasury.equipmentNFT();
    const platformAccount = await treasury.platformPrivateAccount();

    console.log("验证结果:");
    console.log("- USDRWA Token:", usdrwaAddress === config.usdrwaToken ? "✓" : "✗");
    console.log("- Equipment NFT:", nftAddress === config.equipmentNFT ? "✓" : "✗");
    console.log("- Platform Account:", platformAccount === config.platformPrivateAccount ? "✓" : "✗");
    console.log("");

    // ==================== 角色配置 ====================
    console.log("正在验证角色配置...");

    const ADMIN_ROLE = await treasury.ADMIN_ROLE();
    const OPERATOR_ROLE = await treasury.OPERATOR_ROLE();

    const hasAdminRole = await treasury.hasRole(ADMIN_ROLE, deployer.address);
    const hasOperatorRole = await treasury.hasRole(OPERATOR_ROLE, deployer.address);

    console.log("部署者角色:");
    console.log("- ADMIN_ROLE:", hasAdminRole ? "✓" : "✗");
    console.log("- OPERATOR_ROLE:", hasOperatorRole ? "✓" : "✗");
    console.log("");

    // ==================== 保存部署信息 ====================
    const fs = require("fs");
    const networkInfo = await ethers.provider.getNetwork();

    const deploymentInfo = {
        network: networkInfo.name,
        chainId: networkInfo.chainId.toString(),
        deployer: deployer.address,
        timestamp: new Date().toISOString(),
        contracts: {
            treasuryProxy: treasuryAddress,
            treasuryImplementation: implementationAddress,
            proxyAdmin: adminAddress
        },
        config: config
    };

    const outputPath = `./deployments/treasury-${networkInfo.name}-${Date.now()}.json`;
    fs.mkdirSync("./deployments", { recursive: true });
    fs.writeFileSync(outputPath, JSON.stringify(deploymentInfo, null, 2));

    console.log("部署信息已保存到:", outputPath);
    console.log("");

    // ==================== 合约验证 (可选) ====================
    if (process.env.VERIFY_CONTRACTS === "true") {
        console.log("等待区块确认后验证合约...");
        await treasury.deploymentTransaction().wait(6); // 等待6个区块确认

        console.log("正在验证合约...");
        try {
            // 动态引入hardhat以获得hre实例，解决"Cannot find name 'hre'"
            const hre = require("hardhat");
            await hre.run("verify:verify", {
                address: implementationAddress,
                constructorArguments: [],
            });
            console.log("✓ 合约验证成功");
        } catch (error: any) {
            // 若 error 不是 Error 实例，则尝试格式化输出
            const message = error && typeof error === "object" && "message" in error
                ? (error as any).message
                : JSON.stringify(error);
            console.log("合约验证失败:", message);
        }
    }

    // ==================== 后续步骤提示 ====================
    console.log("==================== 后续步骤 ====================");
    console.log("1. 验证合约 (如果在主网或测试网):");
    console.log(`   npx hardhat verify --network <network> ${implementationAddress}`);
    console.log("");
    console.log("2. 注册租赁公司:");
    console.log(`   npx hardhat run scripts/register-company.js --network <network>`);
    console.log("");
    console.log("3. 授予操作员角色 (如需要):");
    console.log(`   npx hardhat run scripts/grant-role.js --network <network>`);
    console.log("");
    console.log("4. 交互合约:");
    console.log(`   代理地址: ${treasuryAddress}`);
    console.log("================================================\n");

    return {
        treasury: treasuryAddress,
        implementation: implementationAddress,
        proxyAdmin: adminAddress
    };
}

// 错误处理
main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("❌ 部署失败:", error);
        process.exit(1);
    });