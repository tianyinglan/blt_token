// scripts/test-frontend-config.js
require('dotenv').config({ path: './frontend/.env.local' });
require('dotenv').config({ path: './frontend/.env' });

console.log('=== 环境变量检查 ===\n');

console.log('从 .env.local 和 .env 读取的配置:');
console.log('POLYGON_RPC_URL:', process.env.POLYGON_RPC_URL);
console.log('RPC_URL:', process.env.RPC_URL);
console.log('USDC_ADDRESS:', process.env.USDC_ADDRESS);
console.log('USDRWA_TOKEN_ADDRESS:', process.env.USDRWA_TOKEN_ADDRESS);
console.log('PRIVATE_KEY:', process.env.PRIVATE_KEY ? process.env.PRIVATE_KEY.substring(0, 10) + '...' : 'undefined');

console.log('\n=== 钱包地址检查 ===\n');

const ethers = require('ethers');

if (process.env.PRIVATE_KEY) {
    const wallet = new ethers.Wallet(process.env.PRIVATE_KEY);
    console.log('私钥对应的钱包地址:', wallet.address);
} else {
    console.log('❌ PRIVATE_KEY 未设置');
}

console.log('\n=== 网络连接测试 ===\n');

async function testConnection() {
    try {
        const rpcUrl = process.env.POLYGON_RPC_URL || process.env.RPC_URL;
        if (!rpcUrl) {
            console.error('❌ RPC URL 未设置');
            return;
        }

        console.log('测试连接到:', rpcUrl);
        const provider = new ethers.JsonRpcProvider(rpcUrl);

        const network = await provider.getNetwork();
        console.log('✅ 连接成功!');
        console.log('网络名称:', network.name);
        console.log('Chain ID:', network.chainId.toString());

        if (process.env.PRIVATE_KEY && process.env.USDC_ADDRESS) {
            const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);

            // 检查 USDC 余额
            const usdcAbi = ['function balanceOf(address) view returns (uint256)'];
            const usdc = new ethers.Contract(process.env.USDC_ADDRESS, usdcAbi, provider);

            const balance = await usdc.balanceOf(wallet.address);
            console.log('\nUSDC 余额:', ethers.formatUnits(balance, 6), 'USDC');
        }

    } catch (error) {
        console.error('❌ 连接失败:', error.message);
    }
}

testConnection().then(() => {
    console.log('\n=== 测试完成 ===');
    process.exit(0);
}).catch(console.error);