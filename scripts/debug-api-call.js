// scripts/debug-api-call.js
// 模拟API调用，调试问题
require('dotenv').config({ path: './frontend/.env.local' });
require('dotenv').config({ path: './frontend/.env' });

const { ethers } = require('ethers');

async function main() {
    console.log('=== 模拟API调用流程 ===\n');

    const POLYGON_RPC_URL = process.env.POLYGON_RPC_URL;
    const PRIVATE_KEY = process.env.PRIVATE_KEY;
    const USDC_ADDRESS = process.env.USDC_ADDRESS;
    const USDRWA_ADDRESS = process.env.USDRWA_TOKEN_ADDRESS;

    console.log('配置:');
    console.log('RPC:', POLYGON_RPC_URL);
    console.log('USDC:', USDC_ADDRESS);
    console.log('USDRWA:', USDRWA_ADDRESS);
    console.log('');

    // 创建 provider 和 wallet (模拟 Web3Client 的构造函数)
    const provider = new ethers.JsonRpcProvider(POLYGON_RPC_URL);
    const wallet = new ethers.Wallet(PRIVATE_KEY, provider);

    console.log('后端钱包地址:', wallet.address);
    console.log('');

    // 1. 合约连接到 provider（错误的方式 - 当前Web3Client的实现）
    console.log('=== 方式1: 合约连接到 provider（当前实现）===');
    const usdrwaWithProvider = new ethers.Contract(
        USDRWA_ADDRESS,
        ['function mintUSDRWA(uint256,address)'],
        provider // ❌ 连接到 provider
    );

    try {
        console.log('尝试 estimateGas...');
        const gas1 = await usdrwaWithProvider.mintUSDRWA.estimateGas(
            ethers.parseUnits('1000', 6),
            USDC_ADDRESS
        );
        console.log('✅ Gas估算成功:', gas1.toString());
    } catch (error) {
        console.log('❌ Gas估算失败:', error.message);
        console.log('   原因: 合约连接到provider，没有指定from地址');
    }

    console.log('');

    // 2. 合约连接到 wallet（正确的方式）
    console.log('=== 方式2: 合约连接到 wallet（正确实现）===');
    const usdrwaWithWallet = new ethers.Contract(
        USDRWA_ADDRESS,
        ['function mintUSDRWA(uint256,address)'],
        wallet // ✅ 连接到 wallet
    );

    try {
        console.log('尝试 estimateGas...');
        const gas2 = await usdrwaWithWallet.mintUSDRWA.estimateGas(
            ethers.parseUnits('1000', 6),
            USDC_ADDRESS
        );
        console.log('✅ Gas估算成功:', gas2.toString());
    } catch (error) {
        console.log('❌ Gas估算失败:', error.message);
    }

    console.log('');
    console.log('=== 结论 ===');
    console.log('Web3Client 需要修改：');
    console.log('1. 合约初始化时应该连接到 wallet，而不是 provider');
    console.log('2. 或者在调用 mintUSDRWA 前使用 contract.connect(wallet)');
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });