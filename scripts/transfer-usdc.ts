// scripts/transfer-usdc.ts
import hre from "hardhat";
import fs from "fs";
const { ethers } = require("hardhat");

/**
 * USDC 转账脚本
 * 
 * 功能:
 * - 向指定地址转账 USDC
 * - 支持从现有合约或部署新合约
 * - 自动验证转账结果
 * 
 * 使用方法:
 * npx hardhat run scripts/transfer-usdc.ts --network <network>
 * 
 * 示例:
 * npx hardhat run scripts/transfer-usdc.ts --network hardhat
 * npx hardhat run scripts/transfer-usdc.ts --network amoy
 */

async function main() {
    console.log("🚀 开始 USDC 转账操作...\n");

    // 获取网络信息
    const network = await ethers.provider.getNetwork();
    const chainId = network.chainId;
    console.log(`📍 网络: ${hre.network.name} (Chain ID: ${chainId})`);

    // 获取部署者账户
    const [deployer] = await ethers.getSigners();
    const deployerAddress = await deployer.getAddress();
    console.log(`👤 发送账户: ${deployerAddress}`);

    const balance = await ethers.provider.getBalance(deployerAddress);
    console.log(`💰 账户余额: ${ethers.formatEther(balance)} MATIC\n`);

    // 转账配置
    const transferConfig = {
        recipientAddress: "0x3fe07f0c213aad8b95102ad480b1bbeddee792b2", // 接收地址
        transferAmount: ethers.parseUnits("100000", 6), // 转账 100,000 USDC (6位小数)
        usdcContractAddress: process.env.USDC_ADDRESS || "" // 从环境变量获取USDC合约地址
    };

    console.log("📋 转账配置:");
    console.log(`   接收地址: ${transferConfig.recipientAddress}`);
    console.log(`   转账金额: 100,000.0 USDC`);
    console.log(`   USDC合约地址: ${transferConfig.usdcContractAddress || "未设置"}\n`);

    let usdcContract;

    // 如果环境变量中有USDC合约地址，使用现有合约
    if (transferConfig.usdcContractAddress) {
        console.log("📄 使用现有 USDC 合约...");
        try {
            usdcContract = await ethers.getContractAt("MockUSDC", transferConfig.usdcContractAddress);
            const symbol = await usdcContract.symbol();
            const decimals = await usdcContract.decimals();
            console.log(`✅ 合约验证成功: ${symbol} (${decimals} 位小数)`);
        } catch (error) {
            console.log("❌ 现有合约验证失败，将部署新合约...");
            transferConfig.usdcContractAddress = "";
        }
    }

    // 如果没有现有合约，部署新合约
    if (!transferConfig.usdcContractAddress) {
        console.log("📄 部署新的 MockUSDC 合约...");

        const MockUSDC = await ethers.getContractFactory("MockUSDC", deployer);
        usdcContract = await MockUSDC.deploy(
            "Mock USD Coin",
            "USDC",
            6 // 6位小数
        );

        await usdcContract.waitForDeployment();
        transferConfig.usdcContractAddress = await usdcContract.getAddress();

        console.log(`✅ MockUSDC 合约部署成功!`);
        console.log(`📍 合约地址: ${transferConfig.usdcContractAddress}`);

        // 向部署者铸造初始代币
        const mintAmount = ethers.parseUnits("1000000", 6); // 铸造100万USDC
        const mintTx = await usdcContract.mint(deployerAddress, mintAmount);
        await mintTx.wait();
        console.log(`✅ 已向部署者铸造 1,000,000 USDC`);
    }

    // 检查发送者余额
    const senderBalance = await usdcContract.balanceOf(deployerAddress);
    console.log(`\n💰 发送者 USDC 余额: ${ethers.formatUnits(senderBalance, 6)} USDC`);

    if (senderBalance < transferConfig.transferAmount) {
        console.log("⚠️  余额不足，正在铸造更多代币...");
        const additionalAmount = transferConfig.transferAmount - senderBalance;
        const mintTx = await usdcContract.mint(deployerAddress, additionalAmount);
        await mintTx.wait();
        console.log(`✅ 已铸造额外 ${ethers.formatUnits(additionalAmount, 6)} USDC`);
    }

    // 执行转账
    console.log(`\n⏳ 正在转账 ${ethers.formatUnits(transferConfig.transferAmount, 6)} USDC 到 ${transferConfig.recipientAddress}...`);

    const transferTx = await usdcContract.transfer(
        transferConfig.recipientAddress,
        transferConfig.transferAmount
    );

    console.log(`📝 交易哈希: ${transferTx.hash}`);
    console.log("⏳ 等待交易确认...");

    const receipt = await transferTx.wait();
    console.log(`✅ 转账成功! 区块: ${receipt?.blockNumber}`);

    // 验证转账结果
    const recipientBalance = await usdcContract.balanceOf(transferConfig.recipientAddress);
    const senderBalanceAfter = await usdcContract.balanceOf(deployerAddress);

    console.log("\n📊 转账结果:");
    console.log(`   接收者余额: ${ethers.formatUnits(recipientBalance, 6)} USDC`);
    console.log(`   发送者余额: ${ethers.formatUnits(senderBalanceAfter, 6)} USDC`);
    console.log(`   实际转账: ${ethers.formatUnits(transferConfig.transferAmount, 6)} USDC`);

    // 保存转账信息
    const transferInfo = {
        timestamp: new Date().toISOString(),
        network: hre.network.name,
        chainId: chainId.toString(),
        sender: deployerAddress,
        recipient: transferConfig.recipientAddress,
        amount: ethers.formatUnits(transferConfig.transferAmount, 6),
        usdcContract: transferConfig.usdcContractAddress,
        transactionHash: transferTx.hash,
        blockNumber: receipt?.blockNumber
    };

    const filename = `transfer-${hre.network.name}-${Date.now()}.json`;
    const filepath = `./transfers/${filename}`;

    // 创建transfers目录
    if (!fs.existsSync('./transfers')) {
        fs.mkdirSync('./transfers', { recursive: true });
    }

    fs.writeFileSync(filepath, JSON.stringify(transferInfo, null, 2));
    console.log(`\n✅ 转账信息已保存至: ${filepath}`);

    console.log("\n🎉 USDC 转账完成!");
    console.log("=".repeat(60));
    console.log(`接收地址: ${transferConfig.recipientAddress}`);
    console.log(`转账金额: 100,000.0 USDC`);
    console.log(`USDC合约: ${transferConfig.usdcContractAddress}`);
    console.log(`交易哈希: ${transferTx.hash}`);
    console.log("=".repeat(60));
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("❌ 转账失败:", error);
        process.exit(1);
    });
