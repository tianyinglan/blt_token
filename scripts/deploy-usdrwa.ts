// scripts/deploy-usdrwa-token-with-usdt.ts
const { ethers, upgrades } = require("hardhat");
import { Contract, Signer } from "ethers";
import * as fs from "fs";
import * as path from "path";

// 类型定义
interface USDCAddresses {
    [network: string]: string;
}

interface DeploymentConfig {
    usdcAddress: string;
    usdtAddress: string;
    usdcPrivateAccount: string;
    platformPrivateAccount: string;
    platformPublicAccount: string;
}

interface ContractInfo {
    proxy: string;
    implementation: string;
    admin: string;
}

interface DeploymentInfo {
    chainId: string;
    networkName: string;
    deployer: string;
    timestamp: string;
    contracts: {
        usdrwaToken: ContractInfo;
        usdc: string;
        usdt: string;
        usdcPrivateAccount: string;
        platformPrivateAccount: string;
        platformPublicAccount: string;
    };
    config: {
        privateAccountShare: string;
        basisPoints: string;
        supportedTokens: string[];
    };
}

// 不同网络的 USDC/USDT 地址
const USDC_ADDRESSES: USDCAddresses = {
    polygon: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
    amoy: "0x5e0836ed4E5f7ED73E881fA5182CF3bcB4C0a96e",
    localhost: "",
    hardhat: ""
};

const USDT_ADDRESSES: USDCAddresses = {
    polygon: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F",
    amoy: "",
    localhost: "",
    hardhat: ""
};

/**
 * 部署或获取 Mock ERC20 代币
 */
async function deployMockToken(
    deployer: Signer,
    name: string,
    symbol: string,
    decimals: number
): Promise<string> {
    console.log(`⚠️  部署 Mock ${symbol}...`);

    const MockToken = await ethers.getContractFactory("MockUSDC", deployer);
    const mockToken = await MockToken.deploy(name, symbol, decimals);
    await mockToken.waitForDeployment();

    const tokenAddress = await mockToken.getAddress();
    console.log(`✅ Mock ${symbol} 部署成功:`, tokenAddress);

    const mintAmount = ethers.parseUnits("1000000", decimals);
    await mockToken.mint(await deployer.getAddress(), mintAmount);
    console.log(`✅ 已向部署者铸造 1,000,000 ${symbol}\n`);

    return tokenAddress;
}

/**
 * 获取部署配置
 */
async function getDeploymentConfig(
    deployer: Signer,
    networkName: string
): Promise<DeploymentConfig> {
    const deployerAddress = await deployer.getAddress();

    // 获取或部署 USDC
    let usdcAddress = process.env.USDC_ADDRESS || USDC_ADDRESSES[networkName] || "";
    if (!usdcAddress) {
        usdcAddress = await deployMockToken(deployer, "USD Coin", "USDC", 6);
    } else {
        console.log("使用现有 USDC 地址:", usdcAddress);
    }

    // 获取或部署 USDT
    let usdtAddress = process.env.USDT_ADDRESS || USDT_ADDRESSES[networkName] || "";
    if (!usdtAddress) {
        usdtAddress = await deployMockToken(deployer, "Tether USD", "USDT", 6);
    } else {
        console.log("使用现有 USDT 地址:", usdtAddress);
    }

    const usdcPrivateAccount = process.env.USDC_PRIVATE_ACCOUNT || deployerAddress;
    const platformPrivateAccount = process.env.PLATFORM_PRIVATE_ACCOUNT || deployerAddress;
    const platformPublicAccount = process.env.PLATFORM_PUBLIC_ACCOUNT || deployerAddress;

    console.log("\n配置信息:");
    console.log("  USDC 地址:", usdcAddress);
    console.log("  USDT 地址:", usdtAddress);
    console.log("  USDC 私有账户:", usdcPrivateAccount);
    console.log("  平台私有账户:", platformPrivateAccount);
    console.log("  平台公用账户:", platformPublicAccount, "\n");

    return {
        usdcAddress,
        usdtAddress,
        usdcPrivateAccount,
        platformPrivateAccount,
        platformPublicAccount
    };
}

/**
 * 添加 USDT 到支持列表
 */
async function addUSDTSupport(
    usdrwaToken: Contract,
    usdtAddress: string,
    deployer: Signer
): Promise<void> {
    console.log("\n🔧 配置支持的代币...");

    // 检查 USDT 是否已经支持
    const isUSDTSupported = await usdrwaToken.supportedTokens(usdtAddress);

    if (isUSDTSupported) {
        console.log("✅ USDT 已在支持列表中");
        return;
    }

    console.log("正在添加 USDT 到支持列表...");

    try {
        const tx = await usdrwaToken.addSupportedToken(usdtAddress);
        console.log("交易已发送:", tx.hash);

        const receipt = await tx.wait();
        console.log("✅ USDT 添加成功，区块:", receipt?.blockNumber);
    } catch (error: any) {
        console.error("❌ 添加 USDT 失败:", error.message);
        throw error;
    }
}

/**
 * 验证支持的代币
 */
async function verifySupportedTokens(usdrwaToken: Contract): Promise<string[]> {
    console.log("\n验证支持的代币列表...");

    const supportedTokens = await usdrwaToken.getSupportedTokens();

    console.log("支持的代币:");
    for (let i = 0; i < supportedTokens.length; i++) {
        const tokenAddress = supportedTokens[i];
        try {
            const token = await ethers.getContractAt("IERC20Metadata", tokenAddress);
            const symbol = await token.symbol();
            console.log(`  ${i + 1}. ${symbol}: ${tokenAddress}`);
        } catch (error) {
            console.log(`  ${i + 1}. Unknown Token: ${tokenAddress}`);
        }
    }

    return supportedTokens;
}

/**
 * 验证合约初始化状态
 */
async function verifyContractState(
    usdrwaToken: Contract,
    deployer: Signer
): Promise<void> {
    console.log("\n验证合约初始化状态...");

    const tokenName = await usdrwaToken.name();
    const tokenSymbol = await usdrwaToken.symbol();
    const owner = await usdrwaToken.owner();
    const privateAccountShare = await usdrwaToken.PRIVATE_ACCOUNT_SHARE();
    const basisPoints = await usdrwaToken.BASIS_POINTS();

    console.log("代币名称:", tokenName);
    console.log("代币符号:", tokenSymbol);
    console.log("合约所有者:", owner);
    console.log(
        "私有账户分配比例:",
        privateAccountShare.toString(),
        "/ 10000 =",
        (Number(privateAccountShare) / 100).toFixed(2) + "%"
    );
    console.log("基点:", basisPoints.toString());

    // 验证角色
    const deployerAddress = await deployer.getAddress();
    const MINTER_ROLE = await usdrwaToken.MINTER_ROLE();
    const BURNER_ROLE = await usdrwaToken.BURNER_ROLE();
    const PAUSER_ROLE = await usdrwaToken.PAUSER_ROLE();
    const TOKEN_MANAGER_ROLE = await usdrwaToken.TOKEN_MANAGER_ROLE();

    const hasMinterRole = await usdrwaToken.hasRole(MINTER_ROLE, deployerAddress);
    const hasBurnerRole = await usdrwaToken.hasRole(BURNER_ROLE, deployerAddress);
    const hasPauserRole = await usdrwaToken.hasRole(PAUSER_ROLE, deployerAddress);
    const hasTokenManagerRole = await usdrwaToken.hasRole(TOKEN_MANAGER_ROLE, deployerAddress);

    console.log("\n角色权限:");
    console.log("  部署者有 MINTER_ROLE:", hasMinterRole);
    console.log("  部署者有 BURNER_ROLE:", hasBurnerRole);
    console.log("  部署者有 PAUSER_ROLE:", hasPauserRole);
    console.log("  部署者有 TOKEN_MANAGER_ROLE:", hasTokenManagerRole);
}

/**
 * 保存部署信息到文件
 */
function saveDeploymentInfo(
    deploymentInfo: DeploymentInfo,
    networkName: string
): void {
    const deploymentsDir = path.join(process.cwd(), "deployments");

    if (!fs.existsSync(deploymentsDir)) {
        fs.mkdirSync(deploymentsDir, { recursive: true });
    }

    const filename = `${networkName}-${Date.now()}.json`;
    const filepath = path.join(deploymentsDir, filename);

    fs.writeFileSync(filepath, JSON.stringify(deploymentInfo, null, 2));
    console.log(`\n✅ 部署信息已保存至: ${filepath}`);

    const latestFilepath = path.join(deploymentsDir, `${networkName}-latest.json`);
    fs.writeFileSync(latestFilepath, JSON.stringify(deploymentInfo, null, 2));
    console.log(`✅ 最新部署信息: ${latestFilepath}`);
}

/**
 * 主部署函数
 */
async function main(): Promise<void> {
    console.log("开始部署 USDRWA Token 合约（支持 USDC & USDT）...\n");

    const [deployer] = await ethers.getSigners();
    const deployerAddress = await deployer.getAddress();
    const balance = await ethers.provider.getBalance(deployerAddress);

    console.log("部署账户:", deployerAddress);
    console.log("账户余额:", ethers.formatEther(balance), "MATIC\n");

    if (balance < ethers.parseEther("0.1")) {
        console.warn("⚠️  警告: 账户余额较低，可能不足以完成部署\n");
    }

    const network = await ethers.provider.getNetwork();
    const networkName = network.name === "unknown" ? "localhost" : network.name;
    console.log("网络:", networkName);
    console.log("Chain ID:", network.chainId.toString(), "\n");

    // 获取部署配置
    const config = await getDeploymentConfig(deployer, networkName);

    // 部署 USDRWA Token 合约
    console.log("正在部署 USDRWA Token 合约...");
    const USDRWAToken = await ethers.getContractFactory("USDRWAToken", deployer);

    const usdrwaToken = await upgrades.deployProxy(
        USDRWAToken,
        [
            config.usdcAddress,
            config.usdcPrivateAccount,
            config.platformPrivateAccount,
            config.platformPublicAccount
        ],
        {
            initializer: "initialize",
            kind: "transparent"
        }
    );

    await usdrwaToken.waitForDeployment();
    const proxyAddress = await usdrwaToken.getAddress();

    console.log("✅ USDRWA Token 代理合约部署成功!");
    console.log("代理地址:", proxyAddress);

    const implementationAddress = await upgrades.erc1967.getImplementationAddress(proxyAddress);
    const adminAddress = await upgrades.erc1967.getAdminAddress(proxyAddress);

    console.log("实现合约地址:", implementationAddress);
    console.log("管理合约地址:", adminAddress);

    // 验证合约状态
    await verifyContractState(usdrwaToken, deployer);

    // 🔑 关键步骤：添加 USDT 支持
    await addUSDTSupport(usdrwaToken, config.usdtAddress, deployer);

    // 验证支持的代币
    const supportedTokens = await verifySupportedTokens(usdrwaToken);

    // 构建部署信息
    const privateAccountShare = await usdrwaToken.PRIVATE_ACCOUNT_SHARE();
    const basisPoints = await usdrwaToken.BASIS_POINTS();

    const deploymentInfo: DeploymentInfo = {
        chainId: network.chainId.toString(),
        networkName: networkName,
        deployer: deployerAddress,
        timestamp: new Date().toISOString(),
        contracts: {
            usdrwaToken: {
                proxy: proxyAddress,
                implementation: implementationAddress,
                admin: adminAddress
            },
            usdc: config.usdcAddress,
            usdt: config.usdtAddress,
            usdcPrivateAccount: config.usdcPrivateAccount,
            platformPrivateAccount: config.platformPrivateAccount,
            platformPublicAccount: config.platformPublicAccount
        },
        config: {
            privateAccountShare: privateAccountShare.toString(),
            basisPoints: basisPoints.toString(),
            supportedTokens: supportedTokens
        }
    };

    // 保存部署信息
    saveDeploymentInfo(deploymentInfo, networkName);

    // 输出完成信息
    console.log("\n🎉 部署完成!");
    console.log("=".repeat(60));
    console.log("USDRWA Token 代理地址:", proxyAddress);
    console.log("实现合约地址:", implementationAddress);
    console.log("USDC 地址:", config.usdcAddress);
    console.log("USDT 地址:", config.usdtAddress);
    console.log("支持的代币数量:", supportedTokens.length);
    console.log("=".repeat(60));

    console.log("\n📝 下一步操作:");
    console.log("1. 保存部署地址到 .env 文件:");
    console.log(`   CONTRACT_ADDRESS=${proxyAddress}`);
    console.log(`   USDC_CONTRACT_ADDRESS=${config.usdcAddress}`);
    console.log(`   USDT_CONTRACT_ADDRESS=${config.usdtAddress}`);
    console.log("\n2. 更新后端配置文件 config.ts");
    console.log("\n3. 测试铸造功能:");
    console.log(`   # USDC 铸造`);
    console.log(`   npx hardhat run scripts/interact-mint.ts --network ${networkName}`);
    console.log(`   # USDT 铸造（需要修改脚本支持 USDT）`);
    console.log("\n4. 如需验证合约:");
    console.log(`   npx hardhat verify --network ${networkName} ${implementationAddress}`);

    console.log("\n✅ 合约已配置完成，支持 USDC 和 USDT 铸造！");
}

main()
    .then(() => process.exit(0))
    .catch((error: Error) => {
        console.error("❌ 部署失败:", error);
        process.exit(1);
    });
