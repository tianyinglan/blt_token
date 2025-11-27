// scripts/check-supported-tokens.ts
const { ethers } = require("hardhat");

async function main() {
    console.log("检查 USDRWA 合约支持的代币...\n");

    const USDC_ADDRESS = process.env.USDC_ADDRESS;
    const USDT_ADDRESS = process.env.USDT_ADDRESS;
    const USDRWA_ADDRESS = process.env.USDRWA_TOKEN_ADDRESS;

    console.log("配置信息:");
    console.log("USDC 地址:", USDC_ADDRESS);
    console.log("USDT 地址:", USDT_ADDRESS);
    console.log("USDRWA 合约:", USDRWA_ADDRESS);
    console.log("=".repeat(60), "\n");

    // 连接到合约
    const usdrwa = await ethers.getContractAt("USDRWAToken", USDRWA_ADDRESS);

    // 获取支持的代币列表
    try {
        const supportedTokens = await usdrwa.getSupportedTokens();
        console.log("支持的代币数量:", supportedTokens.length);
        console.log("\n支持的代币列表:");

        for (let i = 0; i < supportedTokens.length; i++) {
            const tokenAddress = supportedTokens[i];
            console.log(`${i + 1}. ${tokenAddress}`);

            // 尝试获取代币信息
            try {
                const token = await ethers.getContractAt("IERC20Metadata", tokenAddress);
                const symbol = await token.symbol();
                const decimals = await token.decimals();
                console.log(`   名称: ${symbol}, 精度: ${decimals}`);
            } catch (e) {
                console.log(`   (无法获取代币信息)`);
            }
        }

        // 检查 USDC 是否在支持列表中
        console.log("\n" + "=".repeat(60));
        if (USDC_ADDRESS) {
            const isUSDCSupported = await usdrwa.supportedTokens(USDC_ADDRESS);
            console.log(`USDC (${USDC_ADDRESS}) 支持状态:`, isUSDCSupported ? "✅ 已支持" : "❌ 未支持");

            if (!isUSDCSupported) {
                console.log("\n⚠️  USDC 未在支持列表中！");
                console.log("需要调用 addSupportedToken 添加 USDC");
                console.log("\n解决方案:");
                console.log("1. 确保你是合约 owner");
                console.log("2. 运行: npx hardhat run scripts/add-supported-token.ts --network polygon");
            }
        }

        // 检查 USDT 是否在支持列表中
        if (USDT_ADDRESS) {
            const isUSDTSupported = await usdrwa.supportedTokens(USDT_ADDRESS);
            console.log(`USDT (${USDT_ADDRESS}) 支持状态:`, isUSDTSupported ? "✅ 已支持" : "❌ 未支持");

            if (!isUSDTSupported) {
                console.log("\n⚠️  USDT 未在支持列表中！");
            }
        }

    } catch (error: any) {
        console.error("❌ 检查失败:", error.message);
    }

    console.log("\n" + "=".repeat(60));
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });