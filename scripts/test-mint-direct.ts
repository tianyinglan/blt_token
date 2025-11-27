// scripts/test-mint-direct.ts
const { ethers } = require("hardhat");

async function main() {
    console.log("直接测试 mintUSDRWA 调用...\n");

    // 从环境变量获取配置
    const USDC_ADDRESS = process.env.USDC_ADDRESS;
    const USDRWA_ADDRESS = process.env.USDRWA_TOKEN_ADDRESS;
    const PRIVATE_KEY = process.env.PRIVATE_KEY;

    if (!PRIVATE_KEY) {
        console.error("❌ PRIVATE_KEY 未设置");
        process.exit(1);
    }

    console.log("配置信息:");
    console.log("USDC 合约:", USDC_ADDRESS);
    console.log("USDRWA 合约:", USDRWA_ADDRESS);
    console.log("=".repeat(60), "\n");

    // 创建钱包
    const provider = new ethers.JsonRpcProvider("https://polygon-mainnet.g.alchemy.com/v2/JkIknvcijmfI5qN605Jqi7mQ8LZYmvxL");
    const wallet = new ethers.Wallet(PRIVATE_KEY, provider);

    console.log("钱包信息:");
    console.log("钱包地址:", wallet.address);

    const balance = await provider.getBalance(wallet.address);
    console.log("MATIC 余额:", ethers.formatEther(balance), "MATIC");
    console.log("=".repeat(60), "\n");

    // 连接合约
    const usdc = new ethers.Contract(USDC_ADDRESS!, require("../artifacts/contracts/MockUSDC.sol/MockUSDC.json").abi, wallet);
    const usdrwa = new ethers.Contract(USDRWA_ADDRESS!, require("../artifacts/contracts/USDRWAToken.sol/USDRWAToken.json").abi, wallet);

    // 检查 USDC 余额
    const usdcBalance = await usdc.balanceOf(wallet.address);
    console.log("步骤 1: 检查 USDC 余额");
    console.log("钱包 USDC 余额:", ethers.formatUnits(usdcBalance, 6), "USDC\n");

    // 检查授权额度
    const allowance = await usdc.allowance(wallet.address, USDRWA_ADDRESS);
    console.log("步骤 2: 检查授权额度");
    console.log("当前授权额度:", ethers.formatUnits(allowance, 6), "USDC");

    const mintAmount = ethers.parseUnits("1000", 6);
    console.log("需要授权额度:", ethers.formatUnits(mintAmount, 6), "USDC\n");

    // 如果授权不足，先授权
    if (allowance < mintAmount) {
        console.log("⚠️  授权不足，正在授权...");
        const approveTx = await usdc.approve(USDRWA_ADDRESS, ethers.MaxUint256);
        console.log("授权交易哈希:", approveTx.hash);
        await approveTx.wait();
        console.log("✅ 授权成功\n");
    } else {
        console.log("✅ 授权充足\n");
    }

    // 尝试 estimateGas
    console.log("步骤 3: 估算 Gas");
    try {
        const gasEstimate = await usdrwa.mintUSDRWA.estimateGas(
            mintAmount,
            USDC_ADDRESS
        );
        console.log("✅ Gas 估算成功:", gasEstimate.toString());
        console.log("\n现在可以执行 mint 吗？(y/n)");

        // 实际执行 mint
        console.log("\n步骤 4: 执行 mintUSDRWA");
        const tx = await usdrwa.mintUSDRWA(mintAmount, USDC_ADDRESS, {
            gasLimit: (gasEstimate * 120n) / 100n
        });
        console.log("交易哈希:", tx.hash);

        const receipt = await tx.wait();
        console.log("✅ Mint 成功！区块:", receipt.blockNumber);

        // 检查新余额
        const newUSDRWABalance = await usdrwa.balanceOf(wallet.address);
        console.log("新的 USDrwa 余额:", ethers.formatUnits(newUSDRWABalance, 18), "USDrwa");

    } catch (error: any) {
        console.error("❌ 操作失败:", error.message);

        if (error.message.includes("Insufficient token balance")) {
            console.log("\n🔍 调试信息:");
            console.log("合约认为 msg.sender 没有足够的 USDC");
            console.log("msg.sender 应该是:", wallet.address);
            console.log("实际余额:", ethers.formatUnits(usdcBalance, 6), "USDC");
            console.log("需要金额:", ethers.formatUnits(mintAmount, 6), "USDC");
            console.log("\n可能的问题:");
            console.log("1. USDC 合约地址错误");
            console.log("2. USDRWA 合约部署在不同的网络");
            console.log("3. 合约有 bug");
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