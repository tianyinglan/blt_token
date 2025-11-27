// scripts/check-balance.ts
const { ethers } = require("hardhat");

async function main() {
    console.log("检查账户余额...\n");

    // 从环境变量获取配置
    const USDC_ADDRESS = process.env.USDC_ADDRESS;
    const USDRWA_ADDRESS = process.env.USDRWA_TOKEN_ADDRESS;
    const CHECK_ADDRESS = process.env.PLATFORM_PRIVATE_ACCOUNT || "0x3fe07f0c213aad8b95102ad480b1bbeddee792b2";

    console.log("配置信息:");
    console.log("USDC 合约:", USDC_ADDRESS);
    console.log("USDRWA 合约:", USDRWA_ADDRESS);
    console.log("检查地址:", CHECK_ADDRESS);
    console.log("=".repeat(60), "\n");

    // 连接到当前网络
    const [signer] = await ethers.getSigners();
    const network = await ethers.provider.getNetwork();
    console.log("网络信息:");
    console.log("网络名称:", network.name);
    console.log("Chain ID:", network.chainId.toString());
    console.log("RPC URL:", ethers.provider.connection?.url || "N/A");
    console.log("=".repeat(60), "\n");

    // 检查 MATIC 余额
    try {
        const balance = await ethers.provider.getBalance(CHECK_ADDRESS);
        console.log("MATIC 余额:", ethers.formatEther(balance), "MATIC");
    } catch (error: any) {
        console.error("获取 MATIC 余额失败:", error.message);
    }

    // 检查 USDC 余额
    if (USDC_ADDRESS) {
        try {
            const usdc = await ethers.getContractAt("IERC20Metadata", USDC_ADDRESS);
            const balance = await usdc.balanceOf(CHECK_ADDRESS);
            const decimals = await usdc.decimals();
            const symbol = await usdc.symbol();
            console.log(`${symbol} 余额:`, ethers.formatUnits(balance, decimals), symbol);
        } catch (error: any) {
            console.error("获取 USDC 余额失败:", error.message);
        }
    }

    // 检查 USDRWA 余额
    if (USDRWA_ADDRESS) {
        try {
            const usdrwa = await ethers.getContractAt("IERC20Metadata", USDRWA_ADDRESS);
            const balance = await usdrwa.balanceOf(CHECK_ADDRESS);
            const decimals = await usdrwa.decimals();
            const symbol = await usdrwa.symbol();
            console.log(`${symbol} 余额:`, ethers.formatUnits(balance, decimals), symbol);
        } catch (error: any) {
            console.error("获取 USDRWA 余额失败:", error.message);
        }
    }

    console.log("\n" + "=".repeat(60));
    console.log("✅ 检查完成");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });