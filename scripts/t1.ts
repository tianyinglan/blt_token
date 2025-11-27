// Approve交易诊断工具
// 运行: node diagnose_approve.js

const { ethers } = require('ethers');

const config = {
    RPC_URL: 'https://polygon-amoy.g.alchemy.com/v2/JkIknvcijmfI5qN605Jqi7mQ8LZYmvxL',
    USER_ADDRESS: '0x3fe07f0c213aad8b95102ad480b1bbeddee792b2',
    USDC_ADDRESS: '0x08390383e7f2b529e3E99c1D3EA2799A09bEA4D8',
    USDRWA_ADDRESS: '0xB90D73344C1B41bCBDc77573233a626755F109f3',
    RECENT_TX_HASH: '0x011dfb6be79de6e068d4f8cef8d0e4239544df14c0b83ec1677f6a66f13e6282', // 替换为你的approve交易hash
};

const USDC_ABI = [
    'function balanceOf(address) view returns (uint256)',
    'function allowance(address owner, address spender) view returns (uint256)',
    'function decimals() view returns (uint8)',
    'function name() view returns (string)',
    'function symbol() view returns (string)',
];

async function diagnose() {
    console.log('\n🔍 ============ Approve 交易诊断工具 ============\n');

    const provider = new ethers.JsonRpcProvider(config.RPC_URL);
    const usdcContract = new ethers.Contract(config.USDC_ADDRESS, USDC_ABI, provider);

    console.log('📋 配置信息:');
    console.log('-------------------------------------------');
    console.log('用户地址:', config.USER_ADDRESS);
    console.log('USDC合约:', config.USDC_ADDRESS);
    console.log('USDRWA合约:', config.USDRWA_ADDRESS);
    console.log('RPC URL:', config.RPC_URL);
    console.log('-------------------------------------------\n');

    // 1. 检查网络
    console.log('🌐 Step 1: 检查网络连接...');
    try {
        const network = await provider.getNetwork();
        console.log('✅ 网络名称:', network.name);
        console.log('✅ Chain ID:', network.chainId.toString());

        if (network.chainId !== 80002n) {
            console.log('⚠️  警告: 当前不在 Polygon Amoy 测试网 (Chain ID 应该是 80002)');
            console.log('   请确保 MetaMask 连接到正确的网络！\n');
        } else {
            console.log('✅ 网络正确: Polygon Amoy 测试网\n');
        }
    } catch (e) {
        if (e instanceof Error) {
            console.error('❌ 网络连接失败:', e.message);
        } else {
            console.error('❌ 网络连接失败:', e);
        }
        return;
    }

    // 2. 检查USDC合约是否有效
    console.log('📜 Step 2: 检查 USDC 合约...');
    try {
        const name = await usdcContract.name();
        const symbol = await usdcContract.symbol();
        const decimals = await usdcContract.decimals();
        console.log('✅ 代币名称:', name);
        console.log('✅ 代币符号:', symbol);
        console.log('✅ 小数位数:', decimals.toString());
        console.log('✅ USDC 合约有效\n');
    } catch (e) {
        if (e instanceof Error) {
            console.error('❌ USDC 合约无效或无法访问:', e.message);
        } else {
            console.error('❌ USDC 合约无效或无法访问:', e);
        }
        console.error('   可能原因:');
        console.error('   1. USDC_ADDRESS 配置错误');
        console.error('   2. 这不是一个 ERC20 代币合约');
        console.error('   3. 网络配置错误\n');
        return;
    }

    // 3. 检查用户余额
    console.log('💰 Step 3: 检查用户资产...');
    try {
        const maticBalance = await provider.getBalance(config.USER_ADDRESS);
        console.log('MATIC 余额:', ethers.formatEther(maticBalance), 'MATIC');

        if (maticBalance === 0n) {
            console.log('❌ 没有 MATIC 用于支付 gas 费！');
            console.log('   获取测试 MATIC: https://faucet.polygon.technology/\n');
            return;
        } else {
            console.log('✅ MATIC 余额充足\n');
        }

        const decimals = await usdcContract.decimals();
        const usdcBalance = await usdcContract.balanceOf(config.USER_ADDRESS);
        console.log('USDC 余额:', ethers.formatUnits(usdcBalance, decimals), 'USDC');

        if (usdcBalance === 0n) {
            console.log('❌ 没有 USDC 余额！\n');
            return;
        } else {
            console.log('✅ USDC 余额充足\n');
        }
    } catch (e) {
        if (e instanceof Error) {
            console.error('❌ 检查余额失败:', e.message, '\n');
        } else {
            console.error('❌ 检查余额失败:', e, '\n');
        }
        return;
    }

    // 4. 检查当前授权额度
    console.log('🔐 Step 4: 检查当前授权额度...');
    try {
        const decimals = await usdcContract.decimals();
        const allowance = await usdcContract.allowance(
            config.USER_ADDRESS,
            config.USDRWA_ADDRESS
        );
        console.log('当前授权额度:', ethers.formatUnits(allowance, decimals), 'USDC');

        if (allowance === 0n) {
            console.log('❌ 当前授权为 0 - 这就是问题所在！\n');
        } else {
            console.log('✅ 已有授权额度\n');
            return;
        }
    } catch (e) {
        if (e instanceof Error) {
            console.error('❌ 检查授权失败:', e.message, '\n');
        } else {
            console.error('❌ 检查授权失败:', e, '\n');
        }
        return;
    }

    // 5. 检查最近的交易（如果提供了交易hash）
    if (config.RECENT_TX_HASH && config.RECENT_TX_HASH !== 'YOUR_APPROVE_TX_HASH_HERE') {
        console.log('🔎 Step 5: 检查 Approve 交易状态...');
        console.log('交易 Hash:', config.RECENT_TX_HASH);
        try {
            const tx = await provider.getTransaction(config.RECENT_TX_HASH);

            if (!tx) {
                console.log('❌ 找不到该交易！');
                console.log('   可能原因:');
                console.log('   1. 交易 hash 错误');
                console.log('   2. 交易在不同的网络上');
                console.log('   3. 交易还未广播到网络\n');
                return;
            }

            console.log('✅ 找到交易');
            console.log('   From:', tx.from);
            console.log('   To:', tx.to);
            console.log('   Value:', ethers.formatEther(tx.value || 0n), 'MATIC');
            console.log('   Gas Price:', ethers.formatUnits(tx.gasPrice || 0n, 'gwei'), 'Gwei');

            // 检查交易是否已确认
            const receipt = await provider.getTransactionReceipt(config.RECENT_TX_HASH);

            if (!receipt) {
                console.log('⏳ 交易还未被确认（pending）');
                console.log('   请等待交易被打包到区块中\n');
                return;
            }

            console.log('✅ 交易已确认');
            console.log('   区块号:', receipt.blockNumber);
            console.log('   Gas Used:', receipt.gasUsed.toString());

            if (receipt.status === 0) {
                console.log('❌ 交易执行失败（reverted）！');
                console.log('   这是问题的根源！\n');

                console.log('📋 可能的失败原因:');
                console.log('   1. Gas 不足');
                console.log('   2. 合约调用 revert');
                console.log('   3. 授权数据构造错误');
                console.log('   4. 用户余额不足\n');

                console.log('🔧 解决方案:');
                console.log('   1. 在 Polygon Amoy 区块链浏览器查看详细错误:');
                console.log(`      https://amoy.polygonscan.com/tx/${config.RECENT_TX_HASH}`);
                console.log('   2. 检查 gas limit 是否足够');
                console.log('   3. 重新发送 approve 交易\n');
                return;
            } else {
                console.log('✅ 交易执行成功！');
                console.log('   但授权额度仍为 0，说明可能 approve 了错误的地址\n');

                // 解析交易数据
                console.log('📊 交易数据分析:');
                if (tx.data && tx.data.length >= 10) {
                    const methodId = tx.data.slice(0, 10);
                    console.log('   Method ID:', methodId);

                    if (methodId === '0x095ea7b3') {
                        console.log('   ✅ 方法正确: approve(address,uint256)');

                        // 解析参数
                        const dataWithoutMethod = tx.data.slice(10);
                        const spender = '0x' + dataWithoutMethod.slice(24, 64);
                        const amountHex = '0x' + dataWithoutMethod.slice(64, 128);

                        console.log('   Spender (授权给):', spender);
                        console.log('   预期 Spender:', config.USDRWA_ADDRESS);

                        if (spender.toLowerCase() !== config.USDRWA_ADDRESS.toLowerCase()) {
                            console.log('   ❌ Spender 地址不匹配！这就是问题所在！');
                            console.log('   你授权给了错误的地址\n');
                        } else {
                            console.log('   ✅ Spender 地址正确');
                        }

                        try {
                            const amount = BigInt(amountHex);
                            const decimals = await usdcContract.decimals();
                            console.log('   授权金额:', ethers.formatUnits(amount, decimals), 'USDC\n');
                        } catch (e) {
                            console.log('   授权金额: (解析失败)\n');
                        }
                    } else {
                        console.log('   ❌ 方法不正确！这不是 approve 交易');
                        console.log('   预期 Method ID: 0x095ea7b3\n');
                    }
                }
            }
        } catch (e) {
            if (e instanceof Error) {
                console.error('❌ 检查交易失败:', e.message, '\n');
            } else {
                console.error('❌ 检查交易失败:', e, '\n');
            }
        }
    } else {
        console.log('\n💡 提示: 如果你刚发送了 approve 交易，请:');
        console.log('   1. 从 MetaMask 复制交易 hash');
        console.log('   2. 将其填入此脚本的 RECENT_TX_HASH 变量');
        console.log('   3. 重新运行此脚本进行诊断\n');
    }

    // 6. 生成正确的 approve 数据
    console.log('📝 Step 6: 生成正确的 Approve 交易数据...');
    console.log('-------------------------------------------');
    console.log('如果需要手动发送 approve 交易，使用以下参数:\n');

    const approveAmount = ethers.parseUnits('100', 6); // 100 USDC
    const approveData = usdcContract.interface.encodeFunctionData('approve', [
        config.USDRWA_ADDRESS,
        approveAmount
    ]);

    console.log('To:', config.USDC_ADDRESS);
    console.log('Data:', approveData);
    console.log('Value: 0');
    console.log('-------------------------------------------\n');

    // 7. 提供解决方案
    console.log('🔧 ============ 问题排查总结 ============\n');
    console.log('如果 approve 交易一直失败，请检查:\n');
    console.log('1️⃣  网络是否正确 (Polygon Amoy, Chain ID: 80002)');
    console.log('2️⃣  MATIC 余额是否充足（用于 gas）');
    console.log('3️⃣  USDC 余额是否充足');
    console.log('4️⃣  USDC 合约地址是否正确:');
    console.log('   ', config.USDC_ADDRESS);
    console.log('5️⃣  USDRWA 合约地址是否正确:');
    console.log('   ', config.USDRWA_ADDRESS);
    console.log('6️⃣  在区块链浏览器检查交易详情:');
    console.log('    https://amoy.polygonscan.com/address/' + config.USER_ADDRESS);
    console.log('\n==========================================\n');
}

diagnose().catch(console.error);