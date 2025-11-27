// scripts/get-test-usdc.ts
const { ethers } = require("hardhat");

async function main() {
    console.log("获取测试 USDC...\n");

    // 获取签名者
    const [signer] = await ethers.getSigners();
    console.log("当前账户:", signer.address);
    console.log("网络:", (await ethers.provider.getNetwork()).name, "\n");

    // USDC 地址（Amoy 测试网）
    const USDC_ADDRESS = process.env.USDC_ADDRESS || "0x41E94Eb019C0762f9Bfcf9Fb1E58725BfB0e7582";

    // 连接到 USDC 合约
    const USDC = await ethers.getContractAt("IERC20", USDC_ADDRESS);

    // 检查当前余额
    const currentBalance = await USDC.balanceOf(signer.address);
    console.log("当前 USDC 余额:", ethers.formatUnits(currentBalance, 6), "USDC");

    // 尝试从水龙头获取 USDC
    // 注意：这里假设 USDC 合约有 mint 或 faucet 功能
    // 对于真实的测试网 USDC，您可能需要：
    // 1. 使用官方水龙头
    // 2. 从其他账户转账
    // 3. 使用桥接服务

    console.log("\n📝 获取测试 USDC 的方法:");
    console.log("1. 访问 Polygon Amoy 水龙头: https://faucet.polygon.technology/");
    console.log("2. 使用 Aave 水龙头: https://staging.aave.com/faucet/");
    console.log("3. 从其他账户转账测试 USDC");
    console.log("4. 部署 MockUSDC 合约进行测试");

    // 如果是 MockUSDC，尝试 mint
    try {
        const mockUSDC = await ethers.getContractAt("MockUSDC", USDC_ADDRESS);
        const mintAmount = ethers.parseUnits("10000", 6); // 10,000 USDC

        console.log("\n尝试从 MockUSDC 合约 mint 10,000 USDC...");
        const tx = await mockUSDC.mint(signer.address, mintAmount);
        console.log("交易哈希:", tx.hash);

        await tx.wait();
        console.log("✅ 成功 mint 10,000 USDC!");

        const newBalance = await USDC.balanceOf(signer.address);
        console.log("新的 USDC 余额:", ethers.formatUnits(newBalance, 6), "USDC");

    } catch (error: any) {
        console.log("\n⚠️  无法从当前 USDC 合约 mint 代币");
        console.log("这可能是因为:");
        console.log("1. 这是真实的 USDC 合约，没有 mint 功能");
        console.log("2. 您没有 mint 权限");
        console.log("3. 合约接口不匹配");

        console.log("\n建议:");
        console.log("1. 部署 MockUSDC 合约用于测试");
        console.log("2. 使用官方测试网水龙头获取 USDC");
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
