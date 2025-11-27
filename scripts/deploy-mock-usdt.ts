// scripts/deploy-mock-usdc.ts
import hre from "hardhat";
import fs from "fs";
const { ethers } = require("hardhat");

/**
 * MockUSDC 部署脚本
 * 
 * 功能:
 * - 部署 MockUSDC 合约
 * - 自动验证合约部署
 * - 测试基本功能
 * - 保存部署信息
 * 
 * 使用方法:
 * npx hardhat run scripts/deploy-mock-usdc.ts --network <network>
 * 
 * 示例:
 * npx hardhat run scripts/deploy-mock-usdc.ts --network hardhat
 * npx hardhat run scripts/deploy-mock-usdc.ts --network amoy
 * npx hardhat run scripts/deploy-mock-usdc.ts --network polygon
 */

async function main() {
    console.log("🚀 开始部署 OptimizedMockUSDC...\n");

    // 获取网络信息
    const network = await ethers.provider.getNetwork();
    const chainId = network.chainId;
    console.log(`📍 部署网络: ${hre.network.name} (Chain ID: ${chainId})`);

    // 获取部署者账户
    const [deployer] = await ethers.getSigners();
    const deployerAddress = await deployer.getAddress();
    console.log(`👤 部署账户: ${deployerAddress}`);

    const balance = await ethers.provider.getBalance(deployerAddress);
    console.log(`💰 账户余额: ${ethers.formatEther(balance)} MATIC\n`);

    // 配置参数
    const config = {
        name: "Mock USD Coin",
        symbol: "USDT",
        decimals: 6, // USDt 标准是 6 位小数
        initialSupply: ethers.parseUnits("1000000", 6), // 初始铸造 100 万 USDC
        enablePublicMint: true // 测试环境开放公开铸造
    };

    console.log("📋 部署配置:");
    console.log(`   名称: ${config.name}`);
    console.log(`   符号: ${config.symbol}`);
    console.log(`   小数位: ${config.decimals}`);
    console.log(`   初始供应: ${ethers.formatUnits(config.initialSupply, config.decimals)} USDC`);
    console.log(`   公开铸造: ${config.enablePublicMint ? "启用" : "禁用"}\n`);

    // 部署合约
    console.log("⏳ 正在部署合约...");
    const MockUSDC = await ethers.getContractFactory("MockUSDC");
    const usdc = await MockUSDC.deploy(
        config.name,
        config.symbol,
        config.decimals,
        config.initialSupply,
        config.enablePublicMint
    );

    await usdc.waitForDeployment();
    const usdcAddress = await usdc.getAddress();

    console.log(`✅ 合约部署成功!`);
    console.log(`📍 合约地址: ${usdcAddress}\n`);

    // 等待几个区块确认
    console.log("⏳ 等待区块确认...");
    await usdc.deploymentTransaction().wait(1);
    console.log("✅ 区块已确认\n");

    // 验证部署
    console.log("🔍 验证合约部署...");
    const totalSupply = await usdc.totalSupply();
    const ownerBalance = await usdc.balanceOf(deployerAddress);
    const decimals = await usdc.decimals();
    const publicMint = await usdc.publicMintEnabled();
    const name = await usdc.name();
    const symbol = await usdc.symbol();

    console.log(`   名称: ${name}`);
    console.log(`   符号: ${symbol}`);
    console.log(`   总供应量: ${ethers.formatUnits(totalSupply, decimals)} USDC`);
    console.log(`   部署者余额: ${ethers.formatUnits(ownerBalance, decimals)} USDC`);
    console.log(`   小数位: ${decimals}`);
    console.log(`   公开铸造: ${publicMint ? "启用" : "禁用"}\n`);

    // 测试基本功能
    console.log("🧪 测试合约基本功能...");
    try {
        // 测试转账功能
        const testAmount = ethers.parseUnits("100", decimals);
        const testAddress = "0x0000000000000000000000000000000000000001";

        // 测试铸造功能（如果公开铸造启用）
        if (publicMint) {
            console.log("   测试公开铸造功能...");
            const mintTx = await usdc.mint(testAddress, testAmount);
            await mintTx.wait();
            const testBalance = await usdc.balanceOf(testAddress);
            console.log(`   ✅ 铸造测试成功: ${ethers.formatUnits(testBalance, decimals)} USDC`);
        }

        // 测试转账功能
        console.log("   测试转账功能...");
        const transferTx = await usdc.transfer(testAddress, testAmount);
        await transferTx.wait();
        const newBalance = await usdc.balanceOf(deployerAddress);
        console.log(`   ✅ 转账测试成功: 部署者余额 ${ethers.formatUnits(newBalance, decimals)} USDC`);

        console.log("✅ 所有功能测试通过!\n");
    } catch (error: any) {
        console.log(`⚠️  功能测试失败: ${error.message}\n`);
    }

    // 在主网或测试网上验证合约
    if (hre.network.name !== "hardhat" && hre.network.name !== "localhost") {
        console.log("📝 准备在区块浏览器上验证合约...");
        console.log("⏳ 等待 30 秒后开始验证...\n");
        await new Promise(resolve => setTimeout(resolve, 30000));

        try {
            await hre.run("verify:verify", {
                address: usdcAddress,
                constructorArguments: [
                    config.name,
                    config.symbol,
                    config.decimals,
                    config.initialSupply,
                    config.enablePublicMint
                ],
            });
            console.log("✅ 合约验证成功!\n");
        } catch (error: any) {
            if (error.message.includes("Already Verified")) {
                console.log("ℹ️  合约已经验证过了\n");
            } else {
                console.log("❌ 合约验证失败:", error.message);
                console.log("💡 你可以稍后手动验证\n");
            }
        }
    }

    // 输出部署信息摘要
    console.log("=".repeat(60));
    console.log("🎉 部署完成!\n");
    console.log("📋 部署信息摘要:");
    console.log(`   网络: ${hre.network.name}`);
    console.log(`   合约地址: ${usdcAddress}`);
    console.log(`   部署者: ${deployerAddress}`);
    console.log(`   区块浏览器: ${getExplorerUrl(chainId, usdcAddress)}`);
    console.log("=".repeat(60));

    // 保存部署信息
    const deploymentInfo = {
        network: hre.network.name,
        chainId: chainId.toString(),
        contractAddress: usdcAddress,
        deployer: deployerAddress,
        timestamp: new Date().toISOString(),
        config: {
            ...config,
            initialSupply: config.initialSupply.toString()
        },
        contractInfo: {
            name: await usdc.name(),
            symbol: await usdc.symbol(),
            decimals: Number(await usdc.decimals()),
            totalSupply: (await usdc.totalSupply()).toString(),
            publicMintEnabled: await usdc.publicMintEnabled()
        },
        explorerUrl: getExplorerUrl(chainId, usdcAddress),
        deploymentTx: usdc.deploymentTransaction()?.hash
    };

    const filename = `deployments/usdc-${hre.network.name}-${Date.now()}.json`;
    fs.mkdirSync('deployments', { recursive: true });
    fs.writeFileSync(filename, JSON.stringify(deploymentInfo, null, 2));
    console.log(`\n💾 部署信息已保存到: ${filename}`);

    // 创建部署摘要文件
    const summaryFilename = `deployments/latest-usdc-${hre.network.name}.json`;
    fs.writeFileSync(summaryFilename, JSON.stringify(deploymentInfo, null, 2));
    console.log(`📄 最新部署摘要已保存到: ${summaryFilename}`);
}

// 获取区块浏览器 URL
function getExplorerUrl(chainId: bigint, address: string): string {
    const explorers: { [key: number]: string } = {
        137: `https://polygonscan.com/address/${address}`,
        80002: `https://amoy.polygonscan.com/address/${address}`,
        80001: `https://mumbai.polygonscan.com/address/${address}`,
        1: `https://etherscan.io/address/${address}`,
        11155111: `https://sepolia.etherscan.io/address/${address}`,
    };
    return explorers[Number(chainId)] || `Chain ID ${chainId}: ${address}`;
}

// 错误处理
main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("\n❌ 部署失败:");
        console.error(error);
        process.exit(1);
    });