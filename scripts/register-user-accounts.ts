import hre from "hardhat";
const { ethers } = hre as any;

function requireEnv(name: string): string {
    const v = process.env[name];
    if (!v) throw new Error(`Missing env ${name}`);
    return v;
}

async function main() {
    const [deployer] = await ethers.getSigners();
    console.log(`Deployer: ${deployer.address}`);

    const TREASURY_ADDRESS = requireEnv("TREASURY_ADDRESS");

    // 获取合约实例
    const treasury = await ethers.getContractAt("TreasuryManager", TREASURY_ADDRESS);

    // 账户类型枚举值
    const AccountType = {
        PLATFORM_PUBLIC: 0,
        PLATFORM_PRIVATE: 1,
        YIELD: 2,
        MAINTENANCE: 3,
        DEPRECIATION: 4,
        INVESTOR: 5,
        COMPANY: 6,
        TENANT: 7
    };

    console.log("\n=== 用户账户注册演示 ===");

    // 示例：注册投资人账户
    console.log("\n1. 注册投资人账户...");
    try {
        const tx1 = await treasury.registerUserAccount(AccountType.INVESTOR);
        await tx1.wait();
        console.log("✅ 投资人账户注册成功");
    } catch (error) {
        console.log("❌ 投资人账户注册失败:", error.message);
    }

    // 示例：注册租赁公司账户
    console.log("\n2. 注册租赁公司账户...");
    try {
        const tx2 = await treasury.registerUserAccount(AccountType.COMPANY);
        await tx2.wait();
        console.log("✅ 租赁公司账户注册成功");
    } catch (error) {
        console.log("❌ 租赁公司账户注册失败:", error.message);
    }

    // 示例：注册租户账户
    console.log("\n3. 注册租户账户...");
    try {
        const tx3 = await treasury.registerUserAccount(AccountType.TENANT);
        await tx3.wait();
        console.log("✅ 租户账户注册成功");
    } catch (error) {
        console.log("❌ 租户账户注册失败:", error.message);
    }

    // 查询注册结果
    console.log("\n=== 查询注册结果 ===");

    const isRegistered = await treasury.isAccountRegistered(deployer.address);
    console.log(`当前账户是否已注册: ${isRegistered}`);

    if (isRegistered) {
        const userAccount = await treasury.getUserAccount(deployer.address);
        console.log(`账户类型: ${userAccount.accountType}`);
        console.log(`注册时间: ${new Date(Number(userAccount.registeredAt) * 1000).toLocaleString()}`);
        console.log(`是否激活: ${userAccount.isActive}`);
    }

    // 查询所有注册的账户
    console.log("\n=== 所有注册账户 ===");

    const allInvestors = await treasury.getAllInvestors();
    const allCompanies = await treasury.getAllCompanies();
    const allTenants = await treasury.getAllTenants();

    console.log(`投资人数量: ${allInvestors.length}`);
    console.log(`租赁公司数量: ${allCompanies.length}`);
    console.log(`租户数量: ${allTenants.length}`);

    if (allInvestors.length > 0) {
        console.log("投资人地址:", allInvestors);
    }
    if (allCompanies.length > 0) {
        console.log("租赁公司地址:", allCompanies);
    }
    if (allTenants.length > 0) {
        console.log("租户地址:", allTenants);
    }

    console.log("\n=== 使用说明 ===");
    console.log("1. 用户在页面上连接钱包后，可以调用 registerUserAccount() 注册账户");
    console.log("2. 支持注册为投资人(5)、租赁公司(6)或租户(7)");
    console.log("3. 每个地址只能注册一次，但管理员可以更新账户类型");
    console.log("4. 注册后会自动获得相应的角色权限");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
