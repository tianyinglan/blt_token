/**
 * YieldStrategy 合约部署脚本 - Polygon 主网/测试网
 * 使用 Hardhat 和 OpenZeppelin Upgrades 插件
 */

require("dotenv").config();
const { ethers, upgrades } = require("hardhat");
const fs = require("fs");
const path = require("path");

// 从环境变量读取配置
function getConfigFromEnv(network: string) {
    const configs: Record<string, any> = {
        // Polygon 主网
        polygon: {
            networkName: "Polygon Mainnet",
            usdcToken: process.env.POLYGON_USDC_ADDRESS || "0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174",
            treasuryManager: process.env.POLYGON_TREASURY_ADDRESS,
            rpcUrl: process.env.POLYGON_RPC_URL || "https://polygon-rpc.com",
            explorerUrl: "https://polygonscan.com"
        },
        // Polygon Mumbai 测试网
        mumbai: {
            networkName: "Polygon Mumbai Testnet",
            usdcToken: process.env.MUMBAI_USDC_ADDRESS || "0xe6b8a5CF854791412c1f6EFC7CAf629f5Df1c747",
            treasuryManager: process.env.MUMBAI_TREASURY_ADDRESS,
            rpcUrl: process.env.MUMBAI_RPC_URL || "https://rpc-mumbai.maticvigil.com",
            explorerUrl: "https://mumbai.polygonscan.com"
        },
        // Polygon Amoy 测试网
        amoy: {
            networkName: "Polygon Amoy Testnet",
            usdcToken: process.env.USDC_ADDRESS || "0x41E94Eb019C0762f9BfF9A2e2e3A66e023E0c621",
            treasuryManager: process.env.TREASURY_ADDRESS,
            rpcUrl: process.env.AMOY_RPC_URL || "https://rpc-amoy.polygon.technology",
            explorerUrl: "https://amoy.polygonscan.com"
        },
        // 本地开发网络
        localhost: {
            networkName: "Localhost",
            usdcToken: process.env.LOCAL_USDC_ADDRESS || "0x0000000000000000000000000000000000000000",
            treasuryManager: process.env.LOCAL_TREASURY_ADDRESS,
            rpcUrl: process.env.LOCAL_RPC_URL || "http://localhost:8545",
            explorerUrl: "http://localhost:8545"
        },
        // Hardhat 网络
        hardhat: {
            networkName: "Hardhat Network",
            usdcToken: process.env.HARDHAT_USDC_ADDRESS || "0x0000000000000000000000000000000000000000",
            treasuryManager: process.env.HARDHAT_TREASURY_ADDRESS,
            rpcUrl: "http://localhost:8545",
            explorerUrl: "http://localhost:8545"
        }
    };

    const config = configs[network];
    if (!config) {
        throw new Error(`Unknown network: ${network}. Supported networks: ${Object.keys(configs).join(", ")}`);
    }

    // 验证必要的环境变量
    if (!process.env.PRIVATE_KEY) {
        throw new Error("PRIVATE_KEY environment variable is required");
    }

    return config;
}

// 部署合约
async function deployYieldStrategy(network: string) {
    console.log(`\n🚀 开始部署 YieldStrategy 到 ${network}...\n`);

    // 从环境变量获取配置
    const config = getConfigFromEnv(network);

    console.log(`📋 部署配置:`);
    console.log(`   网络: ${config.networkName}`);
    console.log(`   USDC Token: ${config.usdcToken}`);
    console.log(`   Treasury Manager: ${config.treasuryManager || "待部署"}\n`);



    // 获取部署账户
    const [deployer] = await ethers.getSigners();
    console.log(`👤 部署账户: ${deployer.address}`);

    const balance = await ethers.provider.getBalance(deployer.address);
    console.log(`💰 账户余额: ${ethers.formatEther(balance)} MATIC\n`);

    if (balance < ethers.parseEther("0.1")) {
        console.warn("⚠️  警告: 账户余额较低，请确保有足够的 MATIC 支付 gas 费用\n");
    }

    // 如果没有 TreasuryManager，先部署一个模拟的
    let treasuryManagerAddress = config.treasuryManager;
    if (!treasuryManagerAddress) {
        console.log("📦 TreasuryManager 未配置，部署模拟合约...");
        treasuryManagerAddress = await deployMockTreasuryManager();
        console.log(`✅ 模拟 TreasuryManager 已部署: ${treasuryManagerAddress}\n`);
    }

    try {
        // 部署可升级合约
        console.log("📦 部署 YieldStrategy 可升级合约...");
        const YieldStrategy = await ethers.getContractFactory("YieldStrategy");

        const yieldStrategy = await upgrades.deployProxy(
            YieldStrategy,
            [config.usdcToken, treasuryManagerAddress],
            {
                initializer: "initialize",
                kind: "uups" // 或 "transparent" 根据需要选择
            }
        );

        await yieldStrategy.waitForDeployment();
        const proxyAddress = await yieldStrategy.getAddress();
        const implementationAddress = await upgrades.erc1967.getImplementationAddress(proxyAddress);

        console.log(`\n✅ YieldStrategy 部署成功！`);
        console.log(`   代理合约地址: ${proxyAddress}`);
        console.log(`   实现合约地址: ${implementationAddress}\n`);

        // 保存部署信息
        await saveDeployment(network, {
            proxyAddress,
            implementationAddress,
            usdcToken: config.usdcToken,
            treasuryManager: treasuryManagerAddress,
            deployer: deployer.address,
            timestamp: new Date().toISOString(),
            network: config.networkName
        });

        // 设置初始策略（可选）
        if (process.env.SETUP_STRATEGIES === "true") {
            await setupInitialStrategies(yieldStrategy);
        }

        // 验证合约（如果在主网或测试网）
        if (network !== "localhost" && network !== "hardhat") {
            console.log("\n⏳ 等待 30 秒后验证合约...");
            await sleep(30000);
            await verifyContract(implementationAddress);
        }

        return {
            proxy: proxyAddress,
            implementation: implementationAddress
        };

    } catch (error) {
        console.error("\n❌ 部署失败:");
        console.error(error);
        throw error;
    }
}

// 部署模拟 TreasuryManager
async function deployMockTreasuryManager() {
    const MockTreasuryManager = await ethers.getContractFactory("MockTreasuryManager");
    const mock = await MockTreasuryManager.deploy();
    await mock.waitForDeployment();
    return await mock.getAddress();
}

// 设置初始策略
async function setupInitialStrategies(yieldStrategy: any) {
    console.log("\n⚙️  设置初始策略...");

    const strategies = [
        {
            name: "Aave USDC Lending",
            protocol: "0x8dFf5E27EA6b7AC08EbFdf9eB090F32ee9a30fcf", // Aave Pool on Polygon
            token: "0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174",   // USDC
            allocation: 3000, // 30%
            apy: 500 // 5%
        },
        {
            name: "Curve USDC Pool",
            protocol: "0x445FE580eF8d70FF569aB36e80c647af338db351", // Curve Pool
            token: "0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174",   // USDC
            allocation: 2500, // 25%
            apy: 450 // 4.5%
        }
    ];

    for (const strategy of strategies) {
        try {
            const tx = await yieldStrategy.addStrategy(
                strategy.name,
                strategy.protocol,
                strategy.token,
                strategy.allocation,
                strategy.apy
            );
            await tx.wait();
            console.log(`   ✅ 已添加策略: ${strategy.name}`);
        } catch (error: any) {
            console.error(`   ❌ 添加策略失败 (${strategy.name}):`, error.message);
        }
    }
}

// 保存部署信息
async function saveDeployment(network: string, deploymentInfo: any) {
    const deploymentsDir = path.join(__dirname, "../deployments");

    if (!fs.existsSync(deploymentsDir)) {
        fs.mkdirSync(deploymentsDir, { recursive: true });
    }

    const filePath = path.join(deploymentsDir, `${network}.json`);

    let deployments: any = {};
    if (fs.existsSync(filePath)) {
        deployments = JSON.parse(fs.readFileSync(filePath, "utf8"));
    }

    deployments.YieldStrategy = deploymentInfo;

    fs.writeFileSync(filePath, JSON.stringify(deployments, null, 2));
    console.log(`📄 部署信息已保存到: ${filePath}`);
}

// 验证合约
async function verifyContract(address: string) {
    try {
        console.log("\n🔍 验证合约...");
        const { run } = require("hardhat");
        await run("verify:verify", {
            address: address,
            constructorArguments: []
        });
        console.log("✅ 合约验证成功！");
    } catch (error: any) {
        if (error.message.includes("Already Verified")) {
            console.log("ℹ️  合约已经验证过了");
        } else {
            console.error("❌ 验证失败:", error.message);
        }
    }
}

// 升级合约
async function upgradeYieldStrategy(network: string, proxyAddress: string) {
    console.log(`\n🔄 升级 YieldStrategy 合约...\n`);
    console.log(`   网络: ${network}`);
    console.log(`   代理地址: ${proxyAddress}\n`);

    const YieldStrategyV2 = await ethers.getContractFactory("YieldStrategy");

    console.log("⏳ 正在升级...");
    const upgraded = await upgrades.upgradeProxy(proxyAddress, YieldStrategyV2);
    await upgraded.waitForDeployment();

    const newImplementation = await upgrades.erc1967.getImplementationAddress(proxyAddress);

    console.log(`\n✅ 升级成功！`);
    console.log(`   新实现合约地址: ${newImplementation}\n`);

    return newImplementation;
}

// 工具函数
function sleep(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// 主函数
async function main() {
    const network = process.env.NETWORK || "amoy";
    const action = process.env.ACTION || "deploy";

    console.log("╔════════════════════════════════════════════╗");
    console.log("║   YieldStrategy 部署脚本 - Polygon 版     ║");
    console.log("╚════════════════════════════════════════════╝");

    // 显示环境变量信息
    console.log(`\n📋 环境配置:`);
    console.log(`   网络: ${network}`);
    console.log(`   操作: ${action}`);
    console.log(`   RPC URL: ${process.env[`${network.toUpperCase()}_RPC_URL`] || "使用默认"}`);
    console.log(`   USDC 地址: ${process.env[`${network.toUpperCase()}_USDC_ADDRESS`] || "使用默认"}`);
    console.log(`   Treasury 地址: ${process.env[`${network.toUpperCase()}_TREASURY_ADDRESS`] || "未设置"}\n`);

    if (action === "deploy") {
        await deployYieldStrategy(network);
    } else if (action === "upgrade") {
        const proxyAddress = process.env.PROXY_ADDRESS;
        if (!proxyAddress) {
            throw new Error("请设置 PROXY_ADDRESS 环境变量");
        }
        await upgradeYieldStrategy(network, proxyAddress);
    } else {
        throw new Error(`Unknown action: ${action}`);
    }

    console.log("\n✨ 完成！\n");
}

// 运行脚本
if (require.main === module) {
    main()
        .then(() => process.exit(0))
        .catch((error) => {
            console.error(error);
            process.exit(1);
        });
}

module.exports = {
    deployYieldStrategy,
    upgradeYieldStrategy
};