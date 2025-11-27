// scripts/interact-usdrwa.ts
const { ethers } = require("hardhat");

async function main() {
    // 从环境变量获取参数（Hardhat 兼容方式）
    const command = process.env.INTERACT_COMMAND;
    const amount = process.env.INTERACT_AMOUNT;
    const address = process.env.INTERACT_ADDRESS;

    if (!command) {
        console.log("使用方法:");
        console.log("  npm run interact:mint 1000        # 铸造 USDRWA");
        console.log("  npm run interact:burn 100         # 销毁 USDRWA");
        console.log("  npm run interact:balance           # 查询余额");
        console.log("  npm run interact:info              # 查询投资信息");
        console.log("  npm run interact:approve 1000     # 授权 USDC");
        console.log("  npm run interact:pause             # 暂停合约");
        console.log("  npm run interact:unpause           # 恢复合约");
        console.log("  npm run interact:set-treasury 0x... # 设置资金管理合约");
        return;
    }

    // 从环境变量获取合约地址
    const USDRWA_TOKEN_ADDRESS = process.env.USDRWA_TOKEN_ADDRESS;
    const USDC_ADDRESS = process.env.USDC_ADDRESS;

    if (!USDRWA_TOKEN_ADDRESS) {
        console.error("错误: 请在 .env 文件中设置 USDRWA_TOKEN_ADDRESS");
        process.exit(1);
    }

    // 获取签名者
    const [signer] = await ethers.getSigners();
    console.log("当前账户:", signer.address);
    console.log("网络:", (await ethers.provider.getNetwork()).name, "\n");

    // 连接到合约
    const USDRWATokenFactory = await ethers.getContractFactory("USDRWAToken");
    const usdrwaToken = USDRWATokenFactory.attach(USDRWA_TOKEN_ADDRESS);

    // 执行命令
    switch (command) {
        case "mint":
            if (!amount) {
                console.error("错误: 请指定 USDC 数量");
                process.exit(1);
            }
            await mintUSDRWA(usdrwaToken, amount, signer);
            break;

        case "burn":
            if (!amount) {
                console.error("错误: 请指定 USDRWA 数量");
                process.exit(1);
            }
            await burnUSDRWA(usdrwaToken, amount, signer);
            break;

        case "balance":
            await checkBalance(usdrwaToken, signer);
            break;

        case "info":
            await getInvestmentInfo(usdrwaToken, signer);
            break;

        case "approve":
            if (!amount) {
                console.error("错误: 请指定授权的 USDC 数量");
                process.exit(1);
            }
            await approveUSDC(usdrwaToken, amount, signer);
            break;

        case "pause":
            await pauseContract(usdrwaToken);
            break;

        case "unpause":
            await unpauseContract(usdrwaToken);
            break;

        case "set-treasury":
            if (!address) {
                console.error("错误: 请指定新的 Treasury 地址");
                process.exit(1);
            }
            await setTreasuryManager(usdrwaToken, address);
            break;

        default:
            console.error("未知命令:", command);
            process.exit(1);
    }
}

// 铸造 USDRWA
async function mintUSDRWA(
    usdrwaToken: any,
    amount: string,
    signer: any
): Promise<void> {
    if (!amount) {
        console.error("错误: 请指定 USDC 数量");
        process.exit(1);
    }

    const usdcAmount = ethers.parseUnits(amount, 6); // USDC 6位小数
    console.log(`准备使用 ${amount} USDC 铸造 USDRWA...`);

    // 获取 USDC 地址
    const usdcAddress = await usdrwaToken.usdcToken();
    const USDC = await ethers.getContractAt("IERC20", usdcAddress);

    // 检查余额
    const usdcBalance = await USDC.balanceOf(signer.address);
    console.log("USDC 余额:", ethers.formatUnits(usdcBalance, 6), "USDC");

    if (usdcBalance < usdcAmount) {
        console.error("错误: USDC 余额不足");
        process.exit(1);
    }

    // 检查授权
    const allowance = await USDC.allowance(signer.address, await usdrwaToken.getAddress());
    console.log("当前授权额度:", ethers.formatUnits(allowance, 6), "USDC");

    if (allowance < usdcAmount) {
        console.log("\n需要先授权 USDC...");
        const approveTx = await USDC.approve(await usdrwaToken.getAddress(), usdcAmount);
        console.log("授权交易哈希:", approveTx.hash);
        await approveTx.wait();
        console.log("✅ 授权成功\n");
    }

    // 计算预期结果
    const totalUSDRWA = usdcAmount * 10n ** 12n; // 转换精度从6位到18位
    const platformFee = (totalUSDRWA * 100n) / 10000n; // 1%给平台
    const investorShare = totalUSDRWA - platformFee; // 99%给投资人

    console.log("\n预估结果:");
    console.log("  USDC 投入:", ethers.formatUnits(usdcAmount, 6));
    console.log("  USDC 去向: 全部转给 USDC_PRIVATE_ACCOUNT");
    console.log("  投资人获得 (100%):", ethers.formatEther(investorShare), "USDRWA");
    console.log("  总铸造量:", ethers.formatEther(totalUSDRWA), "USDRWA");

    // 铸造
    console.log("\n正在铸造...");
    const tx = await usdrwaToken.mintUSDRWA(usdcAmount);
    console.log("交易哈希:", tx.hash);

    const receipt = await tx.wait();
    console.log("✅ 铸造成功! Gas 使用:", receipt.gasUsed.toString());

    // 显示新余额
    const newUSDRWABalance = await usdrwaToken.balanceOf(signer.address);
    console.log("新的 USDRWA 余额:", ethers.formatEther(newUSDRWABalance), "USDRWA");
}

// 销毁 USDRWA
async function burnUSDRWA(
    usdrwaToken: any,
    amount: string,
    signer: any
): Promise<void> {
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
        console.error("错误: 请指定有效的 USDRWA 数量");
        process.exit(1);
    }

    const usdrwaAmount = ethers.parseEther(amount);
    console.log(`准备销毁 ${amount} USDRWA...`);

    // 检查余额
    const usdrwaBalance = await usdrwaToken.balanceOf(signer.address);
    console.log("USDRWA 余额:", ethers.formatEther(usdrwaBalance), "USDRWA");

    if (usdrwaBalance < usdrwaAmount) {
        console.error("错误: USDRWA 余额不足");
        process.exit(1);
    }

    // 检查 TreasuryManager
    const treasuryManager = await usdrwaToken.treasuryManager();
    if (treasuryManager === ethers.ZeroAddress) {
        console.error("错误: 未设置 TreasuryManager 地址");
        console.log("请先使用以下命令设置:");
        console.log("  npm run interact -- set-treasury <address>");
        process.exit(1);
    }

    console.log("TreasuryManager:", treasuryManager);

    // 销毁
    console.log("\n正在销毁...");
    const tx = await usdrwaToken.burnUSDRWA(usdrwaAmount);
    console.log("交易哈希:", tx.hash);

    const receipt = await tx.wait();
    console.log("✅ 销毁成功! Gas 使用:", receipt.gasUsed.toString());

    // 显示新余额
    const newUSDRWABalance = await usdrwaToken.balanceOf(signer.address);
    console.log("新的 USDRWA 余额:", ethers.formatEther(newUSDRWABalance), "USDRWA");
}

// 查询余额
async function checkBalance(usdrwaToken: any, signer: any): Promise<void> {
    console.log("查询余额信息...\n");

    // USDRWA 余额
    const usdrwaBalance = await usdrwaToken.balanceOf(signer.address);
    console.log("USDRWA 余额:", ethers.formatEther(usdrwaBalance), "USDRWA");

    // USDC 余额
    const usdcAddress = await usdrwaToken.usdcToken();
    const USDC = await ethers.getContractAt("IERC20", usdcAddress);
    const usdcBalance = await USDC.balanceOf(signer.address);
    console.log("USDC 余额:", ethers.formatUnits(usdcBalance, 6), "USDC");

    // 合约统计
    const totalMinted = await usdrwaToken.totalMinted();
    const totalBurned = await usdrwaToken.totalBurned();
    const totalSupply = await usdrwaToken.totalSupply();
    const totalFees = await usdrwaToken.totalFeesCollected();

    console.log("\n合约统计:");
    console.log("  总铸造量:", ethers.formatEther(totalMinted), "USDRWA");
    console.log("  总销毁量:", ethers.formatEther(totalBurned), "USDRWA");
    console.log("  当前总供应:", ethers.formatEther(totalSupply), "USDRWA");
    console.log("  累计手续费:", ethers.formatUnits(totalFees, 6), "USDC");
}

// 查询投资信息
async function getInvestmentInfo(usdrwaToken: any, signer: any): Promise<void> {
    console.log("查询投资信息...\n");

    const info = await usdrwaToken.getUserInvestmentInfo(signer.address);

    console.log("投资金额:", ethers.formatEther(info.investmentAmount), "USDRWA");
    console.log("当前余额:", ethers.formatEther(info.currentBalance), "USDRWA");

    if (info.mintTimestamp > 0) {
        const date = new Date(Number(info.mintTimestamp) * 1000);
        console.log("最后铸造时间:", date.toLocaleString());
    } else {
        console.log("尚未进行过铸造");
    }

    // 计算收益
    if (info.investmentAmount > 0n) {
        const profit = info.currentBalance - info.investmentAmount;
        const profitPercent = (Number(profit) / Number(info.investmentAmount)) * 100;

        console.log("\n收益情况:");
        console.log("  收益/损失:", ethers.formatEther(profit), "USDRWA");
        console.log("  收益率:", profitPercent.toFixed(2), "%");
    }
}

// 授权 USDC
async function approveUSDC(
    usdrwaToken: { usdcToken: () => Promise<string>; getAddress: () => Promise<string> },
    amount: string,
    signer: { address: string }
): Promise<void> {
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
        console.error("错误: 请指定有效的授权数量");
        process.exit(1);
    }

    const usdcAmount = ethers.parseUnits(amount, 6);

    const usdcAddress = await usdrwaToken.usdcToken();
    const USDC = await ethers.getContractAt("IERC20", usdcAddress);

    console.log(`授权 ${amount} USDC 给 USDRWAToken...`);

    const tx = await USDC.approve(await usdrwaToken.getAddress(), usdcAmount);
    console.log("交易哈希:", tx.hash);

    await tx.wait();
    console.log("✅ 授权成功");

    const allowance = await USDC.allowance(signer.address, await usdrwaToken.getAddress());
    console.log("新的授权额度:", ethers.formatUnits(allowance, 6), "USDC");
}

// 暂停合约
async function pauseContract(usdrwaToken: { pause: () => Promise<{ hash: string; wait: () => Promise<void> }> }): Promise<void> {
    console.log("暂停合约...");

    const tx = await usdrwaToken.pause();
    console.log("交易哈希:", tx.hash);

    await tx.wait();
    console.log("✅ 合约已暂停");
}

// 恢复合约
async function unpauseContract(usdrwaToken: { unpause: () => Promise<{ hash: string; wait: () => Promise<void> }> }): Promise<void> {
    console.log("恢复合约...");

    const tx = await usdrwaToken.unpause();
    console.log("交易哈希:", tx.hash);

    await tx.wait();
    console.log("✅ 合约已恢复");
}

// 设置资金管理合约
async function setTreasuryManager(
    usdrwaToken: { setTreasuryManager: (address: string) => Promise<{ hash: string; wait: () => Promise<void> }> },
    address: string
): Promise<void> {
    if (!address || typeof address !== "string" || !address.match(/^0x[a-fA-F0-9]{40}$/)) {
        console.error("错误: 请指定有效的 TreasuryManager 地址");
        process.exit(1);
    }

    console.log(`设置 TreasuryManager 为 ${address}...`);

    const tx = await usdrwaToken.setTreasuryManager(address);
    console.log("交易哈希:", tx.hash);

    await tx.wait();
    console.log("✅ TreasuryManager 设置成功");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });