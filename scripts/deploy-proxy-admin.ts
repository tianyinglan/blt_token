
// scripts/upgrade-proxy.js
const { ethers, upgrades } = require("hardhat");

async function main() {
    // 从命令行参数获取代理地址
    const proxyAddress = process.env.PROXY_ADDRESS;

    if (!proxyAddress) {
        console.error("错误: 请设置 PROXY_ADDRESS 环境变量");
        console.log("使用方法: PROXY_ADDRESS=0x... npx hardhat run scripts/upgrade-proxy.js --network amoy");
        process.exit(1);
    }

    console.log("开始升级 ProxyAdmin 合约...\n");

    // 获取部署者账户
    const [deployer] = await ethers.getSigners();
    console.log("升级账户:", deployer.address);
    console.log("账户余额:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "MATIC\n");

    // 获取当前实现地址
    const currentImplementation = await upgrades.erc1967.getImplementationAddress(proxyAddress);
    console.log("当前代理地址:", proxyAddress);
    console.log("当前实现地址:", currentImplementation, "\n");

    // 部署新的实现合约
    console.log("正在部署新的实现合约...");
    const ProxyAdminV2 = await ethers.getContractFactory("ProxyAdmin");

    const upgraded = await upgrades.upgradeProxy(proxyAddress, ProxyAdminV2);
    await upgraded.waitForDeployment();

    // 获取新的实现地址
    const newImplementation = await upgrades.erc1967.getImplementationAddress(proxyAddress);

    console.log("✅ 升级成功!");
    console.log("新实现地址:", newImplementation, "\n");

    // 验证升级
    console.log("验证升级状态...");
    const owner = await upgraded.owner();
    console.log("合约所有者:", owner);
    console.log("合约地址未变:", proxyAddress === await upgraded.getAddress());

    // 保存升级信息
    const network = await ethers.provider.getNetwork();
    const upgradeInfo = {
        network: network.name,
        chainId: network.chainId.toString(),
        proxyAddress: proxyAddress,
        oldImplementation: currentImplementation,
        newImplementation: newImplementation,
        upgrader: deployer.address,
        timestamp: new Date().toISOString()
    };

    const fs = require("fs");
    const upgradePath = `./deployments/upgrade-${network.name}-${Date.now()}.json`;
    fs.writeFileSync(upgradePath, JSON.stringify(upgradeInfo, null, 2));
    console.log("✅ 升级信息已保存到:", upgradePath, "\n");

    // 等待确认后验证
    if (network.chainId === 137n || network.chainId === 80002n) {
        console.log("等待 5 个区块确认...");
        await upgraded.deploymentTransaction().wait(5);

        console.log("\n请使用以下命令验证新的实现合约:");
        console.log(`npx hardhat verify --network ${network.name} ${newImplementation}`);
    }

    console.log("\n🎉 升级完成!");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("升级失败:", error);
        process.exit(1);
    });