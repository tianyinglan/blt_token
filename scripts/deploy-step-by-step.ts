import hre from "hardhat";
import type { BaseContract } from "ethers";
const { ethers, network } = hre as any;
import fs from "fs";
import path from "path";

// 延迟函数
function sleep(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function deployContract<T extends BaseContract>(
    name: string,
    ...args: any[]
): Promise<T> {
    console.log(`\n🚀 Deploying ${name}...`);
    const Factory = await ethers.getContractFactory(name);

    // 获取当前 gas price 并增加 100% (2x)
    const feeData = await ethers.provider.getFeeData();
    const gasPrice = feeData.gasPrice * 2n; // 加倍

    console.log(`   Gas Price: ${ethers.formatUnits(gasPrice, "gwei")} Gwei`);

    const contract = (await Factory.deploy(...args, {
        gasPrice,
        gasLimit: 15000000 // 15M gas limit
    })) as T;

    console.log(`   Transaction hash: ${contract.deploymentTransaction()?.hash}`);
    console.log(`   Waiting for deployment...`);

    await contract.waitForDeployment();
    const address = await contract.getAddress();
    console.log(`   ✅ ${name} deployed at: ${address}`);

    // 等待 5 秒让区块链稳定
    await sleep(5000);

    return contract;
}

async function initializeContract(
    contract: any,
    name: string,
    method: string,
    ...args: any[]
) {
    console.log(`\n⚙️  Initializing ${name}...`);

    // 获取当前 gas price 并增加 100% (2x)
    const feeData = await ethers.provider.getFeeData();
    const gasPrice = feeData.gasPrice * 2n; // 加倍

    console.log(`   Gas Price: ${ethers.formatUnits(gasPrice, "gwei")} Gwei`);

    const tx = await contract[method](...args, {
        gasPrice,
        gasLimit: 5000000 // 5M gas limit
    });

    console.log(`   Transaction hash: ${tx.hash}`);
    console.log(`   Waiting for confirmation...`);

    await tx.wait(2); // 等待2个确认
    console.log(`   ✅ ${name} initialized`);

    // 等待 5 秒
    await sleep(5000);
}

async function main() {
    const [deployer] = await ethers.getSigners();
    console.log(`\n👤 Deployer: ${deployer.address}`);

    const balance = await ethers.provider.getBalance(deployer.address);
    console.log(`💰 Balance: ${ethers.formatEther(balance)} POL`);

    // 检查 gas price
    const feeData = await ethers.provider.getFeeData();
    console.log(`⛽ Current Gas Price: ${ethers.formatUnits(feeData.gasPrice, "gwei")} Gwei`);

    // 使用测试地址
    const PUBLIC_ACCOUNT = "0x70997970c51812dc3a010c7d01b50e0d17dc79c8";
    const PLATFORM_PUBLIC_ACCOUNT = "0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc";
    const YIELD_ACCOUNT = "0x15d34aaf54267db7d7c367839aaf71a00a2c6a65";
    const MAINTENANCE_ACCOUNT = "0x1cbd3b2770909d4e10f157cabc84c3c21e86fd9d";
    const DEPRECIATION_ACCOUNT = "0x23618e81e3f5cdf7f54c3d65f7fbc0abf5b21e8f";

    // Step 1: Deploy MockUSDC
    console.log("\n" + "=".repeat(60));
    console.log("STEP 1: Deploying MockUSDC");
    console.log("=".repeat(60));
    // MockUSDC constructor: (name, symbol, decimals, initialSupply, enablePublicMint)
    const mockUSDC = await deployContract<BaseContract>(
        "MockUSDC",
        "USD Coin",
        "USDC",
        6,
        ethers.parseUnits("1000000", 6), // 1M USDC initial supply
        true // enable public mint
    );
    const USDC = await mockUSDC.getAddress();

    // Step 2: Deploy ProxyAdmin
    console.log("\n" + "=".repeat(60));
    console.log("STEP 2: Deploying ProxyAdmin (Platform Private Multisig)");
    console.log("=".repeat(60));
    const platformPrivateMultisig = await deployContract<BaseContract>("ProxyAdmin");
    await initializeContract(platformPrivateMultisig, "ProxyAdmin", "initialize");
    const PLATFORM_PRIVATE_ACCOUNT = await platformPrivateMultisig.getAddress();

    // Step 3: Deploy ProxyAdmin for upgrades
    console.log("\n" + "=".repeat(60));
    console.log("STEP 3: Deploying ProxyAdmin for Contract Upgrades");
    console.log("=".repeat(60));
    const proxyAdmin = await deployContract<BaseContract>("ProxyAdmin");
    await initializeContract(proxyAdmin, "ProxyAdmin", "initialize");

    // Step 4: Deploy WLNK Token
    console.log("\n" + "=".repeat(60));
    console.log("STEP 4: Deploying WLNK Token");
    console.log("=".repeat(60));
    const wlnk = await deployContract<BaseContract>("WLNKToken");
    const tempVestingManager = "0x70997970c51812dc3a010c7d01b50e0d17dc79c8";
    const tempTreasury = "0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc";
    const tempEcosystemFund = "0x15d34aaf54267db7d7c367839aaf71a00a2c6a65";
    const tempMarketingWallet = "0x1cbd3b2770909d4e10f157cabc84c3c21e86fd9d";
    await initializeContract(
        wlnk,
        "WLNKToken",
        "initialize",
        tempVestingManager,
        tempTreasury,
        tempEcosystemFund,
        tempMarketingWallet
    );

    // Step 5: Deploy USDRWA Token
    console.log("\n" + "=".repeat(60));
    console.log("STEP 5: Deploying USDRWA Token");
    console.log("=".repeat(60));
    const usdrwa = await deployContract<BaseContract>("USDRWAToken");
    await initializeContract(
        usdrwa,
        "USDRWAToken",
        "initialize",
        USDC,
        PLATFORM_PRIVATE_ACCOUNT,
        PLATFORM_PRIVATE_ACCOUNT,
        PUBLIC_ACCOUNT
    );

    // Step 6: Deploy TreasuryManager
    console.log("\n" + "=".repeat(60));
    console.log("STEP 6: Deploying TreasuryManager");
    console.log("=".repeat(60));
    const treasury = await deployContract<BaseContract>("TreasuryManager");
    await initializeContract(
        treasury,
        "TreasuryManager",
        "initialize",
        USDC,
        await usdrwa.getAddress(),
        [
            PLATFORM_PUBLIC_ACCOUNT,
            PLATFORM_PRIVATE_ACCOUNT,
            YIELD_ACCOUNT,
            MAINTENANCE_ACCOUNT,
            DEPRECIATION_ACCOUNT,
        ]
    );

    // Step 7: Deploy EquipmentNFT
    console.log("\n" + "=".repeat(60));
    console.log("STEP 7: Deploying EquipmentNFT");
    console.log("=".repeat(60));
    const equipment = await deployContract<BaseContract>("EquipmentNFT");
    await initializeContract(equipment, "EquipmentNFT", "initialize");

    // Step 8: Deploy YieldStrategy
    console.log("\n" + "=".repeat(60));
    console.log("STEP 8: Deploying YieldStrategy");
    console.log("=".repeat(60));
    const yieldStrategy = await deployContract<BaseContract>("YieldStrategy");
    await initializeContract(
        yieldStrategy,
        "YieldStrategy",
        "initialize",
        USDC,
        await treasury.getAddress()
    );

    // Step 9: Deploy LeaseLogic
    console.log("\n" + "=".repeat(60));
    console.log("STEP 9: Deploying LeaseLogic");
    console.log("=".repeat(60));
    const leaseLogic = await deployContract<BaseContract>("LeaseLogic");
    await initializeContract(
        leaseLogic,
        "LeaseLogic",
        "initialize",
        USDC,
        await equipment.getAddress(),
        await treasury.getAddress(),
        await usdrwa.getAddress()
    );

    // Step 10: Deploy EmergencyPause
    console.log("\n" + "=".repeat(60));
    console.log("STEP 10: Deploying EmergencyPause");
    console.log("=".repeat(60));
    const emergency = await deployContract<BaseContract>("EmergencyPause");
    await initializeContract(emergency, "EmergencyPause", "initialize");

    // Step 11: Deploy GovernanceDAO
    console.log("\n" + "=".repeat(60));
    console.log("STEP 11: Deploying GovernanceDAO");
    console.log("=".repeat(60));
    const governance = await deployContract<BaseContract>("GovernanceDAO");
    await initializeContract(
        governance,
        "GovernanceDAO",
        "initialize",
        await wlnk.getAddress(),
        await usdrwa.getAddress(),
        await treasury.getAddress()
    );

    // Step 12: Deploy RewardDistributor
    console.log("\n" + "=".repeat(60));
    console.log("STEP 12: Deploying RewardDistributor");
    console.log("=".repeat(60));
    const distributor = await deployContract<BaseContract>("RewardDistributor");
    await initializeContract(
        distributor,
        "RewardDistributor",
        "initialize",
        await wlnk.getAddress(),
        await usdrwa.getAddress(),
        await governance.getAddress(),
        await treasury.getAddress()
    );

    // Save deployment info
    const addresses = {
        network: network.name,
        deployer: deployer.address,
        timestamp: new Date().toISOString(),
        USDC_ADDRESS: USDC,
        PLATFORM_PRIVATE_ACCOUNT,
        PUBLIC_ACCOUNT,
        platformAccounts: {
            PLATFORM_PUBLIC_ACCOUNT,
            PLATFORM_PRIVATE_ACCOUNT,
            YIELD_ACCOUNT,
            MAINTENANCE_ACCOUNT,
            DEPRECIATION_ACCOUNT,
        },
        contracts: {
            ProxyAdmin: await proxyAdmin.getAddress(),
            WLNKToken: await wlnk.getAddress(),
            USDRWAToken: await usdrwa.getAddress(),
            TreasuryManager: await treasury.getAddress(),
            EquipmentNFT: await equipment.getAddress(),
            YieldStrategy: await yieldStrategy.getAddress(),
            LeaseLogic: await leaseLogic.getAddress(),
            EmergencyPause: await emergency.getAddress(),
            GovernanceDAO: await governance.getAddress(),
            RewardDistributor: await distributor.getAddress(),
        },
    };

    const outDir = path.join(process.cwd(), "deployments");
    fs.mkdirSync(outDir, { recursive: true });
    const outPath = path.join(outDir, `${network.name}-${Date.now()}.json`);
    fs.writeFileSync(outPath, JSON.stringify(addresses, null, 2));

    console.log("\n" + "=".repeat(60));
    console.log("🎉 DEPLOYMENT COMPLETE!");
    console.log("=".repeat(60));
    console.log(`\n📄 Deployment info saved to: ${outPath}`);
    console.log("\n📋 Deployed Contracts:");
    Object.entries(addresses.contracts).forEach(([name, addr]) => {
        console.log(`   ${name}: ${addr}`);
    });
}

main().catch((error) => {
    console.error("\n❌ Deployment failed:");
    console.error(error);
    process.exitCode = 1;
});
