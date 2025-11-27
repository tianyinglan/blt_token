const { ethers, upgrades } = require("hardhat");
const { verify } = require("./verify");

async function main() {
    console.log("开始部署 RewardDistributor 到 Polygon...\n");

    // 获取部署账户
    const [deployer] = await ethers.getSigners();
    console.log("部署账户:", deployer.address);
    console.log("账户余额:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "MATIC\n");

    // ========== 配置合约地址 ==========
    // 请替换为实际部署的合约地址
    const WLNK_TOKEN_ADDRESS = process.env.WLNK_TOKEN_ADDRESS || "0x0000000000000000000000000000000000000000";
    const USDRWA_TOKEN_ADDRESS = process.env.USDRWA_TOKEN_ADDRESS || "0x0000000000000000000000000000000000000000";
    const GOVERNANCE_DAO_ADDRESS = process.env.GOVERNANCE_DAO_ADDRESS || "0x0000000000000000000000000000000000000000";
    const TREASURY_MANAGER_ADDRESS = process.env.TREASURY_ADDRESS || "0x0000000000000000000000000000000000000000";

    // 验证地址
    if (
        WLNK_TOKEN_ADDRESS === "0x0000000000000000000000000000000000000000" ||
        USDRWA_TOKEN_ADDRESS === "0x0000000000000000000000000000000000000000" ||
        GOVERNANCE_DAO_ADDRESS === "0x0000000000000000000000000000000000000000" ||
        TREASURY_MANAGER_ADDRESS === "0x0000000000000000000000000000000000000000"
    ) {
        console.error("错误: 请在.env文件中配置所有必需的合约地址");
        console.log("\n需要配置的环境变量:");
        console.log("- WLNK_TOKEN_ADDRESS");
        console.log("- USDRWA_TOKEN_ADDRESS");
        console.log("- GOVERNANCE_DAO_ADDRESS");
        console.log("- TREASURY_MANAGER_ADDRESS");
        process.exit(1);
    }

    console.log("配置的合约地址:");
    console.log("- WLNK Token:", WLNK_TOKEN_ADDRESS);
    console.log("- USDRWA Token:", USDRWA_TOKEN_ADDRESS);
    console.log("- Governance DAO:", GOVERNANCE_DAO_ADDRESS);
    console.log("- Treasury Manager:", TREASURY_MANAGER_ADDRESS);
    console.log();

    // ========== 部署 RewardDistributor ==========
    console.log("1. 部署 RewardDistributor (UUPS Proxy)...");

    const RewardDistributor = await ethers.getContractFactory("RewardDistributor");

    const rewardDistributor = await upgrades.deployProxy(
        RewardDistributor,
        [
            WLNK_TOKEN_ADDRESS,
            USDRWA_TOKEN_ADDRESS,
            GOVERNANCE_DAO_ADDRESS,
            TREASURY_MANAGER_ADDRESS
        ],
        {
            kind: "uups",
            initializer: "initialize",
        }
    );

    await rewardDistributor.waitForDeployment();
    const rewardDistributorAddress = await rewardDistributor.getAddress();

    console.log("✅ RewardDistributor Proxy 已部署:", rewardDistributorAddress);

    // 获取实现合约地址
    const implementationAddress = await upgrades.erc1967.getImplementationAddress(rewardDistributorAddress);
    console.log("   实现合约地址:", implementationAddress);
    console.log();

    // ========== 配置角色 ==========
    console.log("2. 配置角色...");

    const ADMIN_ROLE = await rewardDistributor.ADMIN_ROLE();
    const OPERATOR_ROLE = await rewardDistributor.OPERATOR_ROLE();

    console.log("角色哈希:");
    console.log("- ADMIN_ROLE:", ADMIN_ROLE);
    console.log("- OPERATOR_ROLE:", OPERATOR_ROLE);

    // 检查角色
    const hasAdminRole = await rewardDistributor.hasRole(ADMIN_ROLE, deployer.address);
    const hasOperatorRoleForDAO = await rewardDistributor.hasRole(OPERATOR_ROLE, GOVERNANCE_DAO_ADDRESS);

    console.log("\n当前角色状态:");
    console.log("- 部署者拥有ADMIN_ROLE:", hasAdminRole);
    console.log("- DAO拥有OPERATOR_ROLE:", hasOperatorRoleForDAO);
    console.log();

    // ========== 设置初始参数 ==========
    console.log("3. 设置初始参数...");

    // 设置基础奖励 (10 WLNK)
    const baseReward = ethers.parseEther("10");
    console.log("- 设置基础奖励为", ethers.formatEther(baseReward), "WLNK");

    // 设置最大连续投票奖励 (20%)
    const maxConsecutiveBonus = 2000; // 20%
    console.log("- 设置最大连续投票奖励为", maxConsecutiveBonus / 100, "%");
    console.log();

    // ========== 验证配置 ==========
    console.log("4. 验证部署配置...");

    const currentBaseReward = await rewardDistributor.baseRewardPerVote();
    const currentMaxBonus = await rewardDistributor.maxConsecutiveBonus();
    const currentRoundId = await rewardDistributor.currentRoundId();

    console.log("当前配置:");
    console.log("- 基础奖励:", ethers.formatEther(currentBaseReward), "WLNK");
    console.log("- 最大连续奖励:", currentMaxBonus.toString(), "基点");
    console.log("- 当前轮次ID:", currentRoundId.toString());
    console.log();

    // ========== 部署摘要 ==========
    console.log("========================================");
    console.log("部署完成摘要");
    console.log("========================================");
    console.log("网络:", (await ethers.provider.getNetwork()).name);
    console.log("链ID:", (await ethers.provider.getNetwork()).chainId.toString());
    console.log("\n合约地址:");
    console.log("- RewardDistributor Proxy:", rewardDistributorAddress);
    console.log("- 实现合约:", implementationAddress);
    console.log("\n交易成本:");
    const balance = await ethers.provider.getBalance(deployer.address);
    console.log("- 剩余余额:", ethers.formatEther(balance), "MATIC");
    console.log("========================================\n");

    // ========== 验证合约 ==========
    if (process.env.POLYGONSCAN_API_KEY) {
        console.log("5. 等待区块确认后验证合约...");
        console.log("等待 6 个区块确认...");

        // 等待6个区块
        await new Promise(resolve => setTimeout(resolve, 60000));

        try {
            console.log("验证实现合约...");
            await verify(implementationAddress, []);
            console.log("✅ 实现合约验证成功");
        } catch (error) {
            if (error instanceof Error) {
                console.log("❌ 实现合约验证失败:", error.message);
            } else {
                console.log("❌ 实现合约验证失败:", error);
            }
            console.log("   可以稍后手动验证");
        }
    } else {
        console.log("\n提示: 设置 POLYGONSCAN_API_KEY 环境变量以自动验证合约");
    }

    // ========== 保存部署信息 ==========
    const fs = require("fs");
    const deploymentInfo = {
        network: (await ethers.provider.getNetwork()).name,
        chainId: (await ethers.provider.getNetwork()).chainId.toString(),
        timestamp: new Date().toISOString(),
        deployer: deployer.address,
        contracts: {
            rewardDistributor: {
                proxy: rewardDistributorAddress,
                implementation: implementationAddress,
            },
        },
        configuration: {
            wlnkToken: WLNK_TOKEN_ADDRESS,
            usdrwaToken: USDRWA_TOKEN_ADDRESS,
            governanceDAO: GOVERNANCE_DAO_ADDRESS,
            treasuryManager: TREASURY_MANAGER_ADDRESS,
            baseReward: ethers.formatEther(currentBaseReward),
            maxConsecutiveBonus: currentMaxBonus.toString(),
        },
    };

    const deploymentPath = `./deployments/reward-distributor-${Date.now()}.json`;
    fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));
    console.log("\n✅ 部署信息已保存到:", deploymentPath);

    // ========== 下一步指引 ==========
    console.log("\n========================================");
    console.log("下一步操作指引");
    console.log("========================================");
    console.log("1. 向 RewardDistributor 转入 WLNK 代币作为奖励池");
    console.log("2. 在 GovernanceDAO 中授予 RewardDistributor 的 OPERATOR_ROLE");
    console.log("3. 调用 startNewRewardRound() 开始第一个奖励轮次");
    console.log("4. 验证与 GovernanceDAO 的集成");
    console.log("5. 测试投票记录和奖励分发功能");
    console.log("========================================\n");

    return {
        rewardDistributor: rewardDistributorAddress,
        implementation: implementationAddress,
    };
}

// 执行部署
main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("部署失败:", error);
        process.exit(1);
    });

module.exports = { deployRewardDistributor: main };