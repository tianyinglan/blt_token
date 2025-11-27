/**
 * 分阶段部署脚本 - 第一阶段：仅部署合约
 * 用于gas费用高的情况下分批部署
 */

const { ethers } = require("hardhat");
import hre from "hardhat";

async function main() {
    console.log("开始第一阶段部署 - 仅部署合约...");

    const [deployer] = await ethers.getSigners();
    console.log("部署账户:", deployer.address);
    const balance = await deployer.provider.getBalance(deployer.address);
    console.log("账户余额:", ethers.formatEther(balance), "MATIC");

    // 检查gas价格
    const currentGasPrice = await deployer.provider.getFeeData();
    if (currentGasPrice.gasPrice) {
        console.log("当前网络 Gas Price:", ethers.formatUnits(currentGasPrice.gasPrice, "gwei"), "gwei");
    }

    // 超低gas配置
    const gasConfig = {
        gasLimit: 2000000,
        gasPrice: currentGasPrice.gasPrice ? (currentGasPrice.gasPrice * 70n) / 100n : undefined, // 降低30%
    };

    console.log("使用低Gas配置:", gasConfig);

    // 设置归属开始时间
    const vestingStartTime = Math.floor(new Date("2026-01-01T00:00:00Z").getTime() / 1000);
    console.log("归属开始时间:", new Date(vestingStartTime * 1000).toISOString());

    try {
        // 1. 部署VestingManager
        console.log("\n1. 部署 VestingManager...");
        const VestingManager = await ethers.getContractFactory("VestingManager");
        const vestingManager = await VestingManager.deploy(
            ethers.ZeroAddress,
            vestingStartTime,
            gasConfig
        );
        await vestingManager.waitForDeployment();
        const managerAddress = await vestingManager.getAddress();
        console.log("✓ VestingManager 部署成功:", managerAddress);

        // 2. 部署WLNKToken
        console.log("\n2. 部署 WLNKToken...");
        const WLNKToken = await ethers.getContractFactory("WLNKToken");
        const wlnkToken = await WLNKToken.deploy(managerAddress, gasConfig);
        await wlnkToken.waitForDeployment();
        const tokenAddress = await wlnkToken.getAddress();
        console.log("✓ WLNKToken 部署成功:", tokenAddress);

        // 3. 设置token地址
        console.log("\n3. 设置token地址...");
        const tx = await vestingManager.setToken(tokenAddress, gasConfig);
        await tx.wait();
        console.log("✓ Token地址设置成功");

        // 保存第一阶段信息
        const phase1Info = {
            network: hre.network.name,
            timestamp: new Date().toISOString(),
            phase: 1,
            contracts: {
                wlnkToken: tokenAddress,
                vestingManager: managerAddress
            },
            vestingStartTime: vestingStartTime,
            gasConfig: gasConfig
        };

        const fs = require("fs");
        const filename = `deployment-phase1-${hre.network.name}-${Date.now()}.json`;
        fs.writeFileSync(filename, JSON.stringify(phase1Info, null, 2));

        console.log("\n" + "=".repeat(50));
        console.log("第一阶段部署完成!");
        console.log("=".repeat(50));
        console.log("WLNKToken:", tokenAddress);
        console.log("VestingManager:", managerAddress);
        console.log("部署信息已保存到:", filename);
        console.log("\n下一步：等待gas价格降低后运行第二阶段脚本");

    } catch (error) {
        console.error("第一阶段部署失败:", error);
        throw error;
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });