/**
 * WLNK代币和归属管理器部署脚本（Gas优化版）
 * 使用 Hardhat 部署框架
 */

const { ethers } = require("hardhat");
import hre from "hardhat";

async function main() {
    console.log("开始部署WLNK代币系统（Gas优化版）...");

    const [deployer] = await ethers.getSigners();
    console.log("部署账户:", deployer.address);
    const balance = await deployer.provider.getBalance(deployer.address);
    console.log("账户余额:", ethers.formatEther(balance), "MATIC");

    // 检查并显示当前网络 gas price
    const currentGasPrice = await deployer.provider.getFeeData();
    if (currentGasPrice.gasPrice) {
        console.log("当前网络 Gas Price:", ethers.formatUnits(currentGasPrice.gasPrice, "gwei"), "gwei");
    }

    // 计算优化的 gas price（降低25%）
    const optimizedGasPrice = currentGasPrice.gasPrice
        ? (currentGasPrice.gasPrice * 75n) / 100n
        : undefined;

    if (optimizedGasPrice) {
        console.log("优化后 Gas Price:", ethers.formatUnits(optimizedGasPrice, "gwei"), "gwei");
    }

    // 设置归属开始时间 - 2026年1月1日 00:00:00 UTC
    const vestingStartTime = Math.floor(new Date("2026-01-01T00:00:00Z").getTime() / 1000);
    console.log("归属开始时间:", new Date(vestingStartTime * 1000).toISOString());

    // Gas优化配置
    const gasConfig = {
        gasLimit: 2500000, // 降低gas limit
        ...(optimizedGasPrice && { gasPrice: optimizedGasPrice }), // 使用优化的gas price
        // 或者使用 EIP-1559 格式
        // maxFeePerGas: currentGasPrice.maxFeePerGas ? (currentGasPrice.maxFeePerGas * 80n) / 100n : undefined,
        // maxPriorityFeePerGas: currentGasPrice.maxPriorityFeePerGas ? (currentGasPrice.maxPriorityFeePerGas * 80n) / 100n : undefined,
    };

    console.log("Gas配置:", gasConfig);

    // 检查是否有足够的余额
    const estimatedTotalCost = BigInt(gasConfig.gasLimit) * (optimizedGasPrice || currentGasPrice.gasPrice || 0n) * 8n; // 估计8个交易
    console.log("预估总成本:", ethers.formatEther(estimatedTotalCost), "MATIC");

    if (balance < estimatedTotalCost) {
        console.log("⚠️  警告: 账户余额可能不足以完成部署");
        console.log("建议至少需要:", ethers.formatEther(estimatedTotalCost), "MATIC");

        if (hre.network.name !== "localhost" && hre.network.name !== "hardhat") {
            console.log("请考虑：");
            console.log("1. 充值更多MATIC");
            console.log("2. 等待Gas价格降低");
            console.log("3. 分批部署");
            console.log("按Ctrl+C取消，或等待10秒继续...");
            await new Promise(resolve => setTimeout(resolve, 10000));
        }
    }

    // 1. 首先部署VestingManager（使用零地址作为token地址占位符）
    console.log("\n1. 部署 VestingManager...");
    console.log("   准备部署交易...");
    const VestingManager = await ethers.getContractFactory("VestingManager");

    // 使用优化的 gas 配置
    const deployTx = await VestingManager.deploy(
        ethers.ZeroAddress, // 临时占位符
        vestingStartTime,
        gasConfig
    );

    console.log("   交易已发送，等待确认...");
    console.log("   交易哈希:", deployTx.deploymentTransaction()?.hash);

    const vestingManager = await deployTx.waitForDeployment();
    const managerAddress = await vestingManager.getAddress();
    console.log("VestingManager 部署地址:", managerAddress);

    // 2. 部署WLNKToken（传入VestingManager地址）
    console.log("\n2. 部署 WLNKToken...");
    const WLNKToken = await ethers.getContractFactory("WLNKToken");
    const wlnkToken = await WLNKToken.deploy(managerAddress, gasConfig);
    await wlnkToken.waitForDeployment();
    const tokenAddress = await wlnkToken.getAddress();
    console.log("WLNKToken 部署地址:", tokenAddress);

    // 3. 设置VestingManager的token地址
    console.log("\n3. 设置 VestingManager 的 token 地址...");
    let tx = await vestingManager.setToken(tokenAddress, gasConfig);
    await tx.wait();
    console.log("Token 地址已设置");

    // 4. 验证代币已经铸造到VestingManager
    const managerBalance = await wlnkToken.balanceOf(managerAddress);
    console.log("\n4. 验证代币铸造:");
    console.log("VestingManager 余额:", ethers.formatEther(managerBalance), "WLNK");

    const totalSupply = await wlnkToken.totalSupply();
    if (managerBalance.toString() !== totalSupply.toString()) {
        throw new Error("代币没有完全铸造到VestingManager!");
    }
    console.log("✓ 代币已全部铸造到 VestingManager");

    // 5. 设置受益人地址
    console.log("\n5. 配置受益人地址...");

    const founderAddress1 = process.env.FOUNDER1_ADDRESS || deployer.address;
    const founderAddress2 = process.env.FOUNDER2_ADDRESS || deployer.address;
    const investorAddress = process.env.INVESTOR_ADDRESS || deployer.address;
    const ecosystemAddress = process.env.ECOSYSTEM_FUND || deployer.address;
    const treasuryAddress = process.env.TREASURY_ADDRESS || deployer.address;
    const marketingAddress = process.env.MARKETING_WALLET || deployer.address;

    console.log("受益人地址:");
    console.log("- 创始人1:", founderAddress1);
    console.log("- 创始人2:", founderAddress2);
    console.log("- 投资者:", investorAddress);
    console.log("- 生态系统:", ecosystemAddress);
    console.log("- 国库:", treasuryAddress);
    console.log("- 市场营销:", marketingAddress);

    // 确认是否继续（如果不在本地网络）
    if (hre.network.name !== "localhost" && hre.network.name !== "hardhat") {
        console.log("\n⚠️  警告: 即将部署到", hre.network.name);
        console.log("请确认所有地址正确！");
        console.log("按Ctrl+C取消，或等待5秒继续...");
        await new Promise(resolve => setTimeout(resolve, 5000));
    }

    // 6. 批量创建归属计划（减少交易数量）
    console.log("\n6. 创建归属计划...");

    const beneficiaries = [
        { address: founderAddress1, type: 0, name: "创始人1" },
        { address: founderAddress2, type: 0, name: "创始人2" },
        { address: investorAddress, type: 1, name: "投资者" },
        { address: ecosystemAddress, type: 2, name: "生态系统" },
        { address: treasuryAddress, type: 3, name: "国库" },
        { address: marketingAddress, type: 4, name: "市场营销" }
    ];

    // 分批创建以避免gas不足
    const batchSize = 2;
    for (let i = 0; i < beneficiaries.length; i += batchSize) {
        const batch = beneficiaries.slice(i, i + batchSize);

        for (const beneficiary of batch) {
            console.log(`- 创建${beneficiary.name}归属计划...`);
            try {
                tx = await vestingManager.createVestingSchedule(beneficiary.address, beneficiary.type, gasConfig);
                await tx.wait();
                console.log(`  ✓ ${beneficiary.name}归属计划已创建`);
            } catch (error) {
                console.error(`  ✗ ${beneficiary.name}归属计划创建失败:`, error);
                throw error;
            }
        }

        // 检查剩余余额
        if (i + batchSize < beneficiaries.length) {
            const currentBalance = await deployer.provider.getBalance(deployer.address);
            console.log(`当前余额: ${ethers.formatEther(currentBalance)} MATIC`);

            if (currentBalance < estimatedTotalCost / 4n) {
                console.log("⚠️  余额���足，暂停部署...");
                break;
            }
        }
    }

    // 7. 验证部署
    console.log("\n7. 验证部署...");
    const finalManagerBalance = await wlnkToken.balanceOf(managerAddress);

    console.log("代币总供应量:", ethers.formatEther(totalSupply), "WLNK");
    console.log("VestingManager 持有:", ethers.formatEther(finalManagerBalance), "WLNK");

    // 验证归属计划
    console.log("\n8. 验证归属计划:");

    let totalAllocated = BigInt(0);

    for (const beneficiary of beneficiaries) {
        console.log(`\n--- ${beneficiary.name} (${beneficiary.address}) ---`);
        try {
            const schedule = await vestingManager.vestingSchedules(beneficiary.address);
            console.log(`  Schedule存在: ${schedule.isActive}`);
            console.log(`  总额: ${ethers.formatEther(schedule.totalAmount)} WLNK`);

            if (schedule.isActive) {
                totalAllocated += schedule.totalAmount;
            }
        } catch (error) {
            console.error(`  ✗ 错误:`, error);
        }
    }

    console.log("\n" + "=".repeat(50));
    console.log("总分配金额:", ethers.formatEther(totalAllocated), "WLNK");
    console.log("总供应量:  ", ethers.formatEther(totalSupply), "WLNK");

    // 9. 保存部署信息
    console.log("\n" + "=".repeat(50));
    console.log("=== 部署完成 ===");
    console.log("=".repeat(50));
    console.log("WLNKToken 地址:      ", tokenAddress);
    console.log("VestingManager 地址: ", managerAddress);
    console.log("归属开始时间:        ", new Date(vestingStartTime * 1000).toISOString());
    console.log("网络:                ", hre.network.name);

    const deploymentInfo = {
        network: hre.network.name,
        timestamp: new Date().toISOString(),
        contracts: {
            wlnkToken: tokenAddress,
            vestingManager: managerAddress
        },
        vestingStartTime: vestingStartTime,
        gasOptimization: {
            originalGasPrice: currentGasPrice.gasPrice ? ethers.formatUnits(currentGasPrice.gasPrice, "gwei") + " gwei" : "N/A",
            optimizedGasPrice: optimizedGasPrice ? ethers.formatUnits(optimizedGasPrice, "gwei") + " gwei" : "N/A",
            gasLimit: gasConfig.gasLimit
        },
        beneficiaries: {
            founder1: founderAddress1,
            founder2: founderAddress2,
            investor: investorAddress,
            ecosystem: ecosystemAddress,
            treasury: treasuryAddress,
            marketing: marketingAddress
        }
    };

    const fs = require("fs");
    const filename = `deployment-optimized-${hre.network.name}-${Date.now()}.json`;
    fs.writeFileSync(
        filename,
        JSON.stringify(deploymentInfo, null, 2)
    );
    console.log("\n✓ 部署信息已保存到", filename);

    // 最终余额检查
    const finalBalance = await deployer.provider.getBalance(deployer.address);
    console.log("\n最终账户余额:", ethers.formatEther(finalBalance), "MATIC");
    console.log("使用的Gas费用:", ethers.formatEther(balance - finalBalance), "MATIC");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("\n" + "=".repeat(50));
        console.error("部署失败:");
        console.error("=".repeat(50));
        console.error(error);
        process.exit(1);
    });