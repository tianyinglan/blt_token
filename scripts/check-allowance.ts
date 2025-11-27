// scripts/check-allowance.ts
const { ethers } = require("hardhat");

async function main() {
    console.log("检查代币授权额度...\n");

    // 从环境变量获取配置
    const USDC_ADDRESS = process.env.USDC_ADDRESS;
    const USDRWA_ADDRESS = process.env.USDRWA_TOKEN_ADDRESS;
    const OWNER_ADDRESS = process.env.PLATFORM_PRIVATE_ACCOUNT || "0x3fe07f0c213aad8b95102ad480b1bbeddee792b2";

    console.log("配置信息:");
    console.log("USDC 合约:", USDC_ADDRESS);
    console.log("USDRWA 合约 (spender):", USDRWA_ADDRESS);
    console.log("所有者地址:", OWNER_ADDRESS);
    console.log("=".repeat(60), "\n");

    // 检查 USDC 授权额度
    if (USDC_ADDRESS && USDRWA_ADDRESS) {
        try {
            const usdc = await ethers.getContractAt("IERC20", USDC_ADDRESS);
            const allowance = await usdc.allowance(OWNER_ADDRESS, USDRWA_ADDRESS);
            const decimals = 6; // USDC has 6 decimals

            console.log("当前授权额度:", ethers.formatUnits(allowance, decimals), "USDC");

            if (allowance === 0n) {
                console.log("\n⚠️  警告: 授权额度为 0!");
                console.log("需要先授权 USDC 给 USDRWA 合约才能 mint");
                console.log("\n解决方案:");
                console.log("1. 使用前端调用 approve 函数");
                console.log("2. 或运行脚本授权:");
                console.log(`   npx hardhat run scripts/approve-usdc.ts --network polygon`);
            } else {
                console.log("✅ 已授权，可以进行 mint 操作");
            }
        } catch (error: any) {
            console.error("检查授权失败:", error.message);
        }
    }

    console.log("\n" + "=".repeat(60));
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });