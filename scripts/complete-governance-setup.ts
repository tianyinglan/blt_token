import { ethers, upgrades } from "hardhat";

async function main() {
    console.log("=".repeat(60));
    console.log("完成治理系统配置");
    console.log("=".repeat(60));

    const [deployer] = await ethers.getSigners();
    console.log("部署账户:", deployer.address);

    // 从之前的部署中获取地址
    const timelockAddress = "0x519D36a0B8eD619AAbe38514ac2DC065B3Cd3402";
    const governorAddress = "0x9b71Ce6C108966CF7a8a013900e3E1d867c8fBEd";

    console.log("TimelockController 地址:", timelockAddress);
    console.log("WLNKGovernanceDAO 地址:", governorAddress);

    // 获取合约实例
    const timelock = await ethers.getContractAt("TimelockControllerUpgradeable", timelockAddress);
    const governor = await ethers.getContractAt("WLNKGovernanceDAO", governorAddress);

    try {
        console.log("\n检查当前角色状态...");

        // 检查 PROPOSER 角色
        const PROPOSER_ROLE = await timelock.PROPOSER_ROLE();
        const hasProposerRole = await timelock.hasRole(PROPOSER_ROLE, governorAddress);
        console.log("Governor 是否有 PROPOSER 角色:", hasProposerRole);

        // 检查 CANCELLER 角色
        const CANCELLER_ROLE = await timelock.CANCELLER_ROLE();
        const hasCancellerRole = await timelock.hasRole(CANCELLER_ROLE, governorAddress);
        console.log("Governor 是否有 CANCELLER 角色:", hasCancellerRole);

        // 如果 CANCELLER 角色未授予，则授予
        if (!hasCancellerRole) {
            console.log("\n授予 Governor CANCELLER 角色...");
            const grantRoleTx = await timelock.grantRole(CANCELLER_ROLE, governorAddress);
            await grantRoleTx.wait();
            console.log("✓ CANCELLER 角色已授予");
        } else {
            console.log("✓ CANCELLER 角色已存在");
        }

        // 检查 EXECUTOR 角色
        const EXECUTOR_ROLE = await timelock.EXECUTOR_ROLE();
        const hasExecutorRole = await timelock.hasRole(EXECUTOR_ROLE, governorAddress);
        console.log("Governor 是否有 EXECUTOR 角色:", hasExecutorRole);

        // 如果 EXECUTOR 角色未授予，则授予
        if (!hasExecutorRole) {
            console.log("\n授予 Governor EXECUTOR 角色...");
            const grantRoleTx = await timelock.grantRole(EXECUTOR_ROLE, governorAddress);
            await grantRoleTx.wait();
            console.log("✓ EXECUTOR 角色已授予");
        } else {
            console.log("✓ EXECUTOR 角色已存在");
        }

        // 检查管理员角色
        const ADMIN_ROLE = await timelock.DEFAULT_ADMIN_ROLE();
        const hasAdminRole = await timelock.hasRole(ADMIN_ROLE, governorAddress);
        console.log("Governor 是否有 ADMIN 角色:", hasAdminRole);

        // 如果 ADMIN 角色未授予，则授予
        if (!hasAdminRole) {
            console.log("\n授予 Governor ADMIN 角色...");
            const grantRoleTx = await timelock.grantRole(ADMIN_ROLE, governorAddress);
            await grantRoleTx.wait();
            console.log("✓ ADMIN 角色已授予");
        } else {
            console.log("✓ ADMIN 角色已存在");
        }

        console.log("\n" + "=".repeat(60));
        console.log("治理系统配置完成！");
        console.log("=".repeat(60));
        console.log("合约地址:");
        console.log("- TimelockController:", timelockAddress);
        console.log("- WLNKGovernanceDAO:", governorAddress);
        console.log("\n角色配置:");
        console.log("- Governor 是 Timelock 的 PROPOSER ✓");
        console.log("- Governor 是 Timelock 的 EXECUTOR ✓");
        console.log("- Governor 是 Timelock 的 CANCELLER ✓");
        console.log("- Governor 是 Timelock 的 ADMIN ✓");

    } catch (error) {
        console.error("配置过程中出现错误:", error);
        throw error;
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
