/**
 * WLNK治理系统部署脚本 - Polygon Amoy测试网
 * 使用 Hardhat 和 Upgrades 插件
 */

const { ethers, upgrades } = require("hardhat");
import hre from "hardhat";

async function main() {
    console.log("=".repeat(60));
    console.log("开始部署 WLNK 治理系统到 Polygon Amoy 测试网");
    console.log("=".repeat(60));

    const [deployer] = await ethers.getSigners();
    console.log("\n部署账户:", deployer.address);

    const balance = await deployer.provider.getBalance(deployer.address);
    console.log("账户余额:", ethers.formatEther(balance), "MATIC");

    if (balance < ethers.parseEther("0.1")) {
        console.warn("⚠️  警告: 账户余额较低，请确保有足够的 MATIC 用于部署");
    }

    // 从环境变量读取已部署的合约地址
    const wlnkTokenAddress = process.env.WLNK_TOKEN_ADDRESS;
    const vestingManagerAddress = process.env.VESTING_MANAGER_ADDRESS;

    if (!wlnkTokenAddress || !vestingManagerAddress) {
        throw new Error(
            "请在环境变量中设置 WLNK_TOKEN_ADDRESS 和 VESTING_MANAGER_ADDRESS"
        );
    }

    console.log("\n使用已部署的合约:");
    console.log("- WLNKToken:", wlnkTokenAddress);
    console.log("- VestingManager:", vestingManagerAddress);

    // 验证合约是否存在
    const tokenCode = await ethers.provider.getCode(wlnkTokenAddress);
    const vestingCode = await ethers.provider.getCode(vestingManagerAddress);

    if (tokenCode === "0x" || vestingCode === "0x") {
        throw new Error("合约地址无效或未部署");
    }

    console.log("✓ 合约地址验证通过");

    // ========== 1. 部署 TimelockController（非可升级版本）==========
    console.log("\n" + "=".repeat(60));
    console.log("步骤 1: 部署 TimelockController");
    console.log("=".repeat(60));

    const MIN_DELAY = 2 * 24 * 60 * 60; // 2天延迟
    console.log("最小延迟时间:", MIN_DELAY / 60 / 60, "小时");

    // 使用升级版本的 TimelockController
    const TimelockController = await ethers.getContractFactory(
        "TimelockControllerUpgradeable"
    );

    // 部署时的proposers和executors将在后面设置为Governor地址
    const proposers: string[] = []; // 将在Governor部署后添加
    const executors: string[] = []; // 将在Governor部署后添加
    const admin = deployer.address; // 临时管理员

    console.log("部署参数:");
    console.log("- 最小延迟:", MIN_DELAY, "秒");
    console.log("- 临时管理员:", admin);

    // 使用代理部署 TimelockController
    const timelock = await upgrades.deployProxy(
        TimelockController,
        [MIN_DELAY, proposers, executors, admin],
        {
            initializer: "initialize",
            kind: "transparent" // TimelockController 使用 Transparent Proxy
        }
    );

    await timelock.waitForDeployment();
    const timelockAddress = await timelock.getAddress();
    console.log("✓ TimelockController 部署地址:", timelockAddress);

    // ========== 2. 部署 WLNKGovernanceDAO（使用 UUPS）==========
    console.log("\n" + "=".repeat(60));
    console.log("步骤 2: 部署 WLNKGovernanceDAO");
    console.log("=".repeat(60));

    const WLNKGovernanceDAO = await ethers.getContractFactory(
        "WLNKGovernanceDAO"
    );

    console.log("初始化参数:");
    console.log("- WLNKToken:", wlnkTokenAddress);
    console.log("- VestingManager:", vestingManagerAddress);
    console.log("- Timelock:", timelockAddress);

    const governor = await upgrades.deployProxy(
        WLNKGovernanceDAO,
        [wlnkTokenAddress, vestingManagerAddress, timelockAddress],
        {
            initializer: "initialize",
            kind: "uups"
        }
    );

    await governor.waitForDeployment();
    const governorAddress = await governor.getAddress();
    console.log("✓ WLNKGovernanceDAO 部署地址:", governorAddress);

    // ========== 3. 配置 Timelock 角色 ==========
    console.log("\n" + "=".repeat(60));
    console.log("步骤 3: 配置 Timelock 角色");
    console.log("=".repeat(60));

    const PROPOSER_ROLE = await timelock.PROPOSER_ROLE();
    const EXECUTOR_ROLE = await timelock.EXECUTOR_ROLE();
    const CANCELLER_ROLE = await timelock.CANCELLER_ROLE();
    const DEFAULT_ADMIN_ROLE = await timelock.DEFAULT_ADMIN_ROLE();

    console.log("角色哈希:");
    console.log("- PROPOSER_ROLE:", PROPOSER_ROLE);
    console.log("- EXECUTOR_ROLE:", EXECUTOR_ROLE);
    console.log("- CANCELLER_ROLE:", CANCELLER_ROLE);

    // 授予Governor PROPOSER_ROLE
    console.log("\n授予 Governor PROPOSER 角色...");
    let tx = await timelock.grantRole(PROPOSER_ROLE, governorAddress);
    await tx.wait();
    console.log("✓ PROPOSER 角色已授予");

    // 授予Governor CANCELLER_ROLE
    console.log("授予 Governor CANCELLER 角色...");
    tx = await timelock.grantRole(CANCELLER_ROLE, governorAddress);
    await tx.wait();
    console.log("✓ CANCELLER 角色已授予");

    // 授予任何人 EXECUTOR_ROLE（提案通过后任何人都可以执行）
    console.log("授予所有人 EXECUTOR 角色...");
    tx = await timelock.grantRole(
        EXECUTOR_ROLE,
        ethers.ZeroAddress
    );
    await tx.wait();
    console.log("✓ EXECUTOR 角色已授予所有人");

    // 撤销部署者的 ADMIN 角色（可选）
    console.log("\n⚠️  保留部署者的 ADMIN 角色（建议在确认一切正常后再撤销）");
    console.log("如需撤销，请手动执行:");
    console.log(`timelock.revokeRole("${DEFAULT_ADMIN_ROLE}", "${deployer.address}")`);

    // ========== 4. 验证部署 ==========
    console.log("\n" + "=".repeat(60));
    console.log("步骤 4: 验证部署");
    console.log("=".repeat(60));

    // 验证 Governor 配置
    const votingDelay = await governor.votingDelay();
    const votingPeriod = await governor.votingPeriod();
    const proposalThreshold = await governor.proposalThreshold();
    const currentBlock = await ethers.provider.getBlockNumber();
    const quorum = await governor.quorum(currentBlock - 1);

    console.log("\nGovernor 参数:");
    console.log("- 投票延迟:", Number(votingDelay) / 60 / 60 / 24, "天");
    console.log("- 投票期:", Number(votingPeriod) / 60 / 60 / 24, "天");
    console.log("- 提案门槛:", ethers.formatEther(proposalThreshold), "WLNK");
    console.log("- 法定人数:", ethers.formatEther(quorum), "WLNK (4%)");

    // 验证角色
    const hasProposerRole = await timelock.hasRole(
        PROPOSER_ROLE,
        governorAddress
    );
    const hasExecutorRole = await timelock.hasRole(
        EXECUTOR_ROLE,
        ethers.ZeroAddress
    );
    const hasCancellerRole = await timelock.hasRole(
        CANCELLER_ROLE,
        governorAddress
    );

    console.log("\nTimelock 角色验证:");
    console.log("- Governor 拥有 PROPOSER:", hasProposerRole ? "✓" : "✗");
    console.log("- 所有人拥有 EXECUTOR:", hasExecutorRole ? "✓" : "✗");
    console.log("- Governor 拥有 CANCELLER:", hasCancellerRole ? "✓" : "✗");

    if (!hasProposerRole || !hasExecutorRole || !hasCancellerRole) {
        throw new Error("角色配置失败！");
    }

    // 获取 Governor 实现地址
    const implementationAddress = await upgrades.erc1967.getImplementationAddress(
        governorAddress
    );
    console.log("\nGovernor 实现合约地址:", implementationAddress);

    // ========== 5. 保存部署信息 ==========
    console.log("\n" + "=".repeat(60));
    console.log("步骤 5: 保存部署信息");
    console.log("=".repeat(60));

    const deploymentInfo = {
        network: hre.network.name,
        chainId: Number((await ethers.provider.getNetwork()).chainId),
        timestamp: new Date().toISOString(),
        deployer: deployer.address,
        contracts: {
            wlnkToken: wlnkTokenAddress,
            vestingManager: vestingManagerAddress,
            timelock: timelockAddress,
            governor: {
                proxy: governorAddress,
                implementation: implementationAddress
            }
        },
        configuration: {
            minDelay: MIN_DELAY,
            votingDelay: Number(votingDelay),
            votingPeriod: Number(votingPeriod),
            proposalThreshold: ethers.formatEther(proposalThreshold),
            quorumPercentage: 4
        },
        roles: {
            proposer: governorAddress,
            executor: "0x0000000000000000000000000000000000000000 (Everyone)",
            canceller: governorAddress,
            admin: deployer.address
        },
        upgradeability: {
            timelock: "Non-upgradeable",
            governor: "UUPS (Upgradeable)"
        }
    };

    const fs = require("fs");
    const filename = `deployment-governance-${hre.network.name}-${Date.now()}.json`;
    fs.writeFileSync(filename, JSON.stringify(deploymentInfo, null, 2));
    console.log("✓ 部署信息已保存到", filename);

    // ========== 部署完成 ==========
    console.log("\n" + "=".repeat(60));
    console.log("部署完成！");
    console.log("=".repeat(60));

    console.log("\n合约地址摘要:");
    console.log("- WLNKToken:             ", wlnkTokenAddress);
    console.log("- VestingManager:        ", vestingManagerAddress);
    console.log("- TimelockController:    ", timelockAddress);
    console.log("- GovernanceDAO (Proxy): ", governorAddress);
    console.log("- GovernanceDAO (Impl):  ", implementationAddress);

    // ========== 后续步骤 ==========
    console.log("\n" + "=".repeat(60));
    console.log("后续步骤:");
    console.log("=".repeat(60));

    console.log("\n1. 验证合约 (推荐):");
    console.log(`   # 验证 Timelock`);
    console.log(`   npx hardhat verify --network amoy ${timelockAddress} ${MIN_DELAY} "[]" "[]" "${deployer.address}"`);
    console.log(`   `);
    console.log(`   # 验证 Governor Implementation`);
    console.log(`   npx hardhat verify --network amoy ${implementationAddress}`);

    console.log("\n2. 将以下地址添加到环境变量:");
    console.log(`   TIMELOCK_ADDRESS=${timelockAddress}`);
    console.log(`   GOVERNOR_ADDRESS=${governorAddress}`);

    console.log("\n3. 用户需要先 delegate 投票权才能参与治理:");
    console.log("   wlnkToken.delegate(自己的地址)");

    console.log("\n4. 测试治理系统:");
    console.log("   npx hardhat run scripts/test-governance.ts --network amoy");

    console.log("\n5. 撤销部署者管理员权限（在确认一切正常后）:");
    console.log(`   timelock.revokeRole(DEFAULT_ADMIN_ROLE, "${deployer.address}")`);

    console.log("\n6. 浏览器查看:");
    console.log(`   Timelock: https://amoy.polygonscan.com/address/${timelockAddress}`);
    console.log(`   Governor: https://amoy.polygonscan.com/address/${governorAddress}`);

    console.log("\n" + "=".repeat(60));
    console.log("部署脚本执行完毕");
    console.log("=".repeat(60));
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("\n" + "=".repeat(60));
        console.error("部署失败:");
        console.error("=".repeat(60));
        console.error(error);
        process.exit(1);
    });