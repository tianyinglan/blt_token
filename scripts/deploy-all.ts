import hre from "hardhat";
import type { BaseContract } from "ethers";
const { ethers, network } = hre as any;
import fs from "fs";
import path from "path";

function requireEnv(name: string): string {
    const v = process.env[name];
    if (!v) throw new Error(`Missing env ${name}`);
    return v;
}

async function deployContract<T extends BaseContract>(
    name: string
): Promise<T> {
    const Factory = await ethers.getContractFactory(name);
    const contract = (await Factory.deploy()) as T;
    await contract.waitForDeployment();
    return contract;
}

async function main() {
    const [deployer] = await ethers.getSigners();
    console.log(`Deployer: ${deployer.address}`);

    // Deploy MockUSDC first
    const MockUSDC = await ethers.getContractFactory("MockUSDC");
    const mockUSDC = await MockUSDC.deploy("USD Coin", "USDC", 6);
    await mockUSDC.waitForDeployment();
    console.log(`MockUSDC deployed at: ${await mockUSDC.getAddress()}`);
    const USDC = await mockUSDC.getAddress();

    // 使用测试地址（小写格式避免校验和问题）
    const PUBLIC_ACCOUNT = "0x70997970c51812dc3a010c7d01b50e0d17dc79c8";
    const PLATFORM_PUBLIC_ACCOUNT = "0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc";
    const YIELD_ACCOUNT = "0x15d34aaf54267db7d7c367839aaf71a00a2c6a65";
    const MAINTENANCE_ACCOUNT = "0x1cbd3b2770909d4e10f157cabc84c3c21e86fd9d";
    const DEPRECIATION_ACCOUNT = "0x23618e81e3f5cdf7f54c3d65f7fbc0abf5b21e8f";

    // 部署一个简单的多签合约作为平台私有账户
    const SimpleMultisig = await ethers.getContractFactory("ProxyAdmin");
    const platformPrivateMultisig = await SimpleMultisig.deploy();
    await platformPrivateMultisig.waitForDeployment();
    await (await (platformPrivateMultisig as any).initialize()).wait();
    console.log(`Platform Private Multisig deployed at: ${await platformPrivateMultisig.getAddress()}`);
    const PLATFORM_PRIVATE_ACCOUNT = await platformPrivateMultisig.getAddress();

    // 1) Core tokens / admin tools
    const proxyAdmin = await deployContract<BaseContract>("ProxyAdmin");
    await (await (proxyAdmin as any).initialize()).wait();
    console.log(`ProxyAdmin deployed at: ${await proxyAdmin.getAddress()}`);

    const wlnk = await deployContract<BaseContract>("WLNKToken");
    // 使用有效的测试地址作为初始化参数
    const tempVestingManager = "0x70997970c51812dc3a010c7d01b50e0d17dc79c8";
    const tempTreasury = "0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc";
    const tempEcosystemFund = "0x15d34aaf54267db7d7c367839aaf71a00a2c6a65";
    const tempMarketingWallet = "0x1cbd3b2770909d4e10f157cabc84c3c21e86fd9d";

    await (await (wlnk as any).initialize(
        tempVestingManager,
        tempTreasury,
        tempEcosystemFund,
        tempMarketingWallet
    )).wait();
    console.log(`WLNK deployed at: ${await wlnk.getAddress()}`);

    const usdrwa = await deployContract<BaseContract>("USDRWAToken");
    await (await (usdrwa as any).initialize(USDC, PLATFORM_PRIVATE_ACCOUNT, PLATFORM_PRIVATE_ACCOUNT, PUBLIC_ACCOUNT)).wait();
    console.log(`USDRWA deployed at: ${await usdrwa.getAddress()}`);

    // 2) Treasury (needs USDC, USDRWA + platform accounts only)
    const treasury = await deployContract<BaseContract>("TreasuryManager");
    await (
        await (treasury as any).initialize(USDC, await usdrwa.getAddress(), [
            PLATFORM_PUBLIC_ACCOUNT,
            PLATFORM_PRIVATE_ACCOUNT,
            YIELD_ACCOUNT,
            MAINTENANCE_ACCOUNT,
            DEPRECIATION_ACCOUNT,
        ])
    ).wait();
    console.log(`TreasuryManager deployed at: ${await treasury.getAddress()}`);

    // 3) Equipment
    const equipment = await deployContract<BaseContract>("EquipmentNFT");
    await (await (equipment as any).initialize()).wait();
    console.log(`EquipmentNFT deployed at: ${await equipment.getAddress()}`);

    // 4) Yield strategy (needs USDC, Treasury)
    const yieldStrategy = await deployContract<BaseContract>("YieldStrategy");
    await (
        await (yieldStrategy as any).initialize(USDC, await treasury.getAddress())
    ).wait();
    console.log(`YieldStrategy deployed at: ${await yieldStrategy.getAddress()}`);

    // 5) Lease logic (needs USDC, Equipment, Treasury, USDRWA)
    const leaseLogic = await deployContract<BaseContract>("LeaseLogic");
    await (
        await (leaseLogic as any).initialize(
            USDC,
            await equipment.getAddress(),
            await treasury.getAddress(),
            await usdrwa.getAddress()
        )
    ).wait();
    console.log(`LeaseLogic deployed at: ${await leaseLogic.getAddress()}`);

    // 6) Emergency pause
    const emergency = await deployContract<BaseContract>("EmergencyPause");
    await (await (emergency as any).initialize()).wait();
    console.log(`EmergencyPause deployed at: ${await emergency.getAddress()}`);

    // 7) Governance (needs WLNK, USDRWA, Treasury)
    const governance = await deployContract<BaseContract>("GovernanceDAO");
    await (
        await (governance as any).initialize(
            await wlnk.getAddress(),
            await usdrwa.getAddress(),
            await treasury.getAddress()
        )
    ).wait();
    console.log(`GovernanceDAO deployed at: ${await governance.getAddress()}`);

    // 8) Reward distributor (needs WLNK, USDRWA, DAO, Treasury)
    const distributor = await deployContract<BaseContract>("RewardDistributor");
    await (
        await (distributor as any).initialize(
            await wlnk.getAddress(),
            await usdrwa.getAddress(),
            await governance.getAddress(),
            await treasury.getAddress()
        )
    ).wait();
    console.log(`RewardDistributor deployed at: ${await distributor.getAddress()}`);

    // Output summary JSON per network
    const addresses = {
        network: network.name,
        deployer: deployer.address,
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
        note: "User accounts (investors, companies, tenants) are registered dynamically via registerUserAccount() function",
    } as const;

    const outDir = path.join(process.cwd(), "deployments");
    fs.mkdirSync(outDir, { recursive: true });
    const outPath = path.join(outDir, `${network.name}.json`);
    fs.writeFileSync(outPath, JSON.stringify(addresses, null, 2));
    console.log(`\nSaved deployments to: ${outPath}`);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});


