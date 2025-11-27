const hre = require("hardhat");

async function main() {
    console.log("🚀 Starting deployment to local network...\n");

    const [deployer] = await hre.ethers.getSigners();
    console.log("📝 Deploying contracts with account:", deployer.address);

    const balance = await hre.ethers.provider.getBalance(deployer.address);
    console.log("💰 Account balance:", hre.ethers.formatEther(balance), "ETH\n");

    // 部署 Mock USDC
    console.log("📝 Deploying Mock USDC...");
    const MockUSDC = await hre.ethers.getContractFactory("MockUSDC");
    const usdc = await MockUSDC.deploy("USDC", "USDC", 6);
    await usdc.waitForDeployment();
    const usdcAddress = await usdc.getAddress();
    console.log("✅ USDC deployed to:", usdcAddress);

    // 部署 Mock USDT
    console.log("\n📝 Deploying Mock USDT...");
    const MockUSDT = await hre.ethers.getContractFactory("MockERC20");
    const usdt = await MockUSDT.deploy("Tether USD", "USDT", 6);
    await usdt.waitForDeployment();
    const usdtAddress = await usdt.getAddress();
    console.log("✅ USDT deployed to:", usdtAddress);

    // 给 deployer 铸造测试代币
    console.log("\n💰 Minting test tokens to deployer...");
    const mintAmount = hre.ethers.parseUnits("1000000", 6); // 1,000,000 tokens

    await usdc.mint(deployer.address, mintAmount);
    console.log("✅ Minted 1,000,000 USDC to", deployer.address);

    await usdt.mint(deployer.address, mintAmount);
    console.log("✅ Minted 1,000,000 USDT to", deployer.address);

    // 验证余额
    const usdcBalance = await usdc.balanceOf(deployer.address);
    const usdtBalance = await usdt.balanceOf(deployer.address);
    console.log("\n📊 Balances:");
    console.log("USDC:", hre.ethers.formatUnits(usdcBalance, 6));
    console.log("USDT:", hre.ethers.formatUnits(usdtBalance, 6));

    // 输出配置信息
    console.log("\n" + "=".repeat(70));
    console.log("📋 Copy these addresses to your .env file:");
    console.log("=".repeat(70));
    console.log(`USDC_CONTRACT_ADDRESS=${usdcAddress}`);
    console.log(`USDT_CONTRACT_ADDRESS=${usdtAddress}`);
    console.log(`USDC_ADDRESS=${usdcAddress}`);
    console.log(`USDT_ADDRESS=${usdtAddress}`);
    console.log("=".repeat(70));

    console.log("\n✅ Deployment completed successfully!");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("❌ Deployment failed:", error);
        process.exit(1);
    });