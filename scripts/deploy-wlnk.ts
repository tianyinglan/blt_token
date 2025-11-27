/**
 * WLNK代币和归属管理器部署脚本（修复版）
 * 使用 Hardhat 部署框架
 */

const { ethers } = require("hardhat");
import hre from "hardhat";

async function main() {
    console.log("开始部署WLNK代币系统...");

    const [deployer] = await ethers.getSigners();
    console.log("部署账户:", deployer.address);
    const balance = await deployer.provider.getBalance(deployer.address);
    console.log("账户余额:", ethers.formatEther(balance), "MATIC");

    // 检查并显示当前网络 gas price
    const currentGasPrice = await deployer.provider.getFeeData();
    if (currentGasPrice.gasPrice) {
        console.log("当前网络 Gas Price:", ethers.formatUnits(currentGasPrice.gasPrice, "gwei"), "gwei");
    }

    // 设置归属开始时间 - 2026年1月1日 00:00:00 UTC
    const vestingStartTime = Math.floor(new Date("2026-01-01T00:00:00Z").getTime() / 1000);
    console.log("归属开始时间:", new Date(vestingStartTime * 1000).toISOString());

    // 1. 首先部署VestingManager（使用零地址作为token地址占位符）
    console.log("\n1. 部署 VestingManager...");
    console.log("   准备部署交易...");
    const VestingManager = await ethers.getContractFactory("VestingManager");

    // 使用显式的 gas 配置
    const deployTx = await VestingManager.deploy(
        ethers.ZeroAddress, // 临时占位符
        vestingStartTime,
        {
            gasLimit: 3000000, // 3M gas limit for VestingManager
        }
    );

    console.log("   交易已发送，等待确认...");
    console.log("   交易哈希:", deployTx.deploymentTransaction()?.hash);

    const vestingManager = await deployTx.waitForDeployment();
    const managerAddress = await vestingManager.getAddress();
    console.log("VestingManager 部署地址:", managerAddress);

    // 2. 部署WLNKToken（传入VestingManager地址）
    console.log("\n2. 部署 WLNKToken...");
    const WLNKToken = await ethers.getContractFactory("WLNKToken");
    const wlnkToken = await WLNKToken.deploy(managerAddress);
    await wlnkToken.waitForDeployment();
    const tokenAddress = await wlnkToken.getAddress();
    console.log("WLNKToken 部署地址:", tokenAddress);

    // 3. 设置VestingManager的token地址
    console.log("\n3. 设置 VestingManager 的 token 地址...");
    let tx = await vestingManager.setToken(tokenAddress);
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

    // 6. 创建归属计划
    console.log("\n6. 创建归属计划...");

    // 创始人1 - 10M
    console.log("- 创建创始人1归属计划...");
    tx = await vestingManager.createVestingSchedule(founderAddress1, 0); // VestingType.FOUNDER
    await tx.wait();
    console.log("  ✓ 创始人1归属计划已创建");

    // 创始人2 - 10M
    console.log("- 创建创始人2归属计划...");
    tx = await vestingManager.createVestingSchedule(founderAddress2, 0);
    await tx.wait();
    console.log("  ✓ 创始人2归属计划已创建");

    // 投资者 - 20M
    console.log("- 创建投资者归属计划...");
    tx = await vestingManager.createVestingSchedule(investorAddress, 1);
    await tx.wait();
    console.log("  ✓ 投资者归属计划已创建");

    // 生态系统 - 40M
    console.log("- 创建生态系统归属计划...");
    tx = await vestingManager.createVestingSchedule(ecosystemAddress, 2);
    await tx.wait();
    console.log("  ✓ 生态系统归属计划已创建");

    // 国库 - 15M
    console.log("- 创建国库归属计划...");
    tx = await vestingManager.createVestingSchedule(treasuryAddress, 3);
    await tx.wait();
    console.log("  ✓ 国库归属计划已创建");

    // 市场营销 - 5M
    console.log("- 创建市场营销归属计划...");
    tx = await vestingManager.createVestingSchedule(marketingAddress, 4);
    await tx.wait();
    console.log("  ✓ 市场营销归属计划已创建");

    // 7. 验证部署
    console.log("\n7. 验证部署...");
    const finalManagerBalance = await wlnkToken.balanceOf(managerAddress);

    console.log("代币总供应量:", ethers.formatEther(totalSupply), "WLNK");
    console.log("VestingManager 持有:", ethers.formatEther(finalManagerBalance), "WLNK");

    // 验证归属计划
    console.log("\n8. 验证归属计划:");

    // 首先检查时间信息
    try {
        const timeInfo = await vestingManager.getTimeInfo();
        console.log("\n时间信息:");
        console.log("  当前时间:", new Date(Number(timeInfo.currentTime) * 1000).toISOString());
        console.log("  归属开始时间:", new Date(Number(timeInfo.vestingStart) * 1000).toISOString());
        console.log("  归属是否已开始:", timeInfo.vestingStarted);
    } catch (error) {
        console.log("⚠️  无法获取时间信息 (可能需要添加 getTimeInfo 函数)");
    }

    const beneficiaries = [
        { address: founderAddress1, name: "创始人1", type: 0 },
        { address: founderAddress2, name: "创始人2", type: 0 },
        { address: investorAddress, name: "投资者", type: 1 },
        { address: ecosystemAddress, name: "生态系统", type: 2 },
        { address: treasuryAddress, name: "国库", type: 3 },
        { address: marketingAddress, name: "市场营销", type: 4 }
    ];

    let totalAllocated = BigInt(0);

    for (const beneficiary of beneficiaries) {
        console.log(`\n--- ${beneficiary.name} (${beneficiary.address}) ---`);
        try {
            // 首先检查schedule是否存在
            const schedule = await vestingManager.vestingSchedules(beneficiary.address);
            console.log(`  Schedule存在: ${schedule.isActive}`);
            console.log(`  总额: ${ethers.formatEther(schedule.totalAmount)} WLNK`);

            if (!schedule.isActive) {
                console.log("  ⚠️  归属计划未激活");
                continue;
            }

            // 然后获取完整信息
            const info = await vestingManager.getVestingInfo(beneficiary.address);
            console.log(`  类型: ${info.vestingType}`);
            console.log(`  已释放: ${ethers.formatEther(info.releasedAmount)} WLNK`);
            console.log(`  可释放: ${ethers.formatEther(info.releasableAmount)} WLNK`);
            console.log(`  已归属: ${ethers.formatEther(info.vestedAmount)} WLNK`);
            console.log(`  开始时间: ${new Date(Number(info.startTime) * 1000).toISOString()}`);
            console.log(`  ✓ 状态: 正常`);

            totalAllocated += info.totalAmount;
        } catch (error: unknown) {
            if (error instanceof Error) {
                console.error(`  ✗ 错误: ${error.message}`);
            } else {
                console.error(`  ✗ 错误:`, error);
            }
            // 尝试获取更多调试信息
            try {
                const schedule = await vestingManager.vestingSchedules(beneficiary.address);
                console.log(`  调试 - 总额: ${ethers.formatEther(schedule.totalAmount)}`);
                console.log(`  调试 - 已释放: ${ethers.formatEther(schedule.releasedAmount)}`);
                console.log(`  调试 - 类型: ${schedule.vestingType}`);
                totalAllocated += schedule.totalAmount;
            } catch (debugError) {
                if (debugError instanceof Error) {
                    console.error(`  无法获取调试信息: ${debugError.message}`);
                } else {
                    console.error(`  无法获取调试信息:`, debugError);
                }
            }
        }
    }
    console.log("\n" + "=".repeat(50));
    console.log("总分配金额:", ethers.formatEther(totalAllocated), "WLNK");
    console.log("总供应量:  ", ethers.formatEther(totalSupply), "WLNK");

    if (totalAllocated.toString() === totalSupply.toString()) {
        console.log("✓ 分配金额与总供应量匹配!");
    } else {
        console.log("✗ 警告: 分配金额与总供应量不匹配!");
    }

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
        beneficiaries: {
            founder1: founderAddress1,
            founder2: founderAddress2,
            investor: investorAddress,
            ecosystem: ecosystemAddress,
            treasury: treasuryAddress,
            marketing: marketingAddress
        },
        allocation: {
            founder: ethers.formatEther(10_000_000n * 10n ** 18n) + " WLNK (per founder)",
            investor: ethers.formatEther(20_000_000n * 10n ** 18n) + " WLNK",
            ecosystem: ethers.formatEther(40_000_000n * 10n ** 18n) + " WLNK",
            treasury: ethers.formatEther(15_000_000n * 10n ** 18n) + " WLNK",
            marketing: ethers.formatEther(5_000_000n * 10n ** 18n) + " WLNK",
            total: ethers.formatEther(100_000_000n * 10n ** 18n) + " WLNK"
        }
    };

    const fs = require("fs");
    const filename = `deployment-${hre.network.name}-${Date.now()}.json`;
    fs.writeFileSync(
        filename,
        JSON.stringify(deploymentInfo, null, 2)
    );
    console.log("\n✓ 部署信息已保存到", filename);

    // 10. 后续步骤提示
    console.log("\n" + "=".repeat(50));
    console.log("下一步操作:");
    console.log("=".repeat(50));
    console.log("1. 验证合约 (如果部署到公共网络):");
    console.log("   npx hardhat verify --network <network> " + tokenAddress);
    console.log("   npx hardhat verify --network <network> " + managerAddress);
    console.log("\n2. 受益人可以调用 release() 来领取代币");
    console.log("\n3. 查看归属信息:");
    console.log("   vestingManager.getVestingInfo(<beneficiary_address>)");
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