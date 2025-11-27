#!/usr/bin/env node

/**
 * 环境变量设置脚本
 * 自动创建和验证环境变量配置
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const question = (prompt) => new Promise((resolve) => rl.question(prompt, resolve));

class EnvSetup {
    constructor() {
        this.envPath = '.env.local';
        this.examplePath = 'env.example';
        this.config = {};
    }

    async run() {
        console.log('🚀 环境变量设置向导\n');

        try {
            await this.checkExistingEnv();
            await this.collectEnvVars();
            await this.validateConfig();
            await this.createEnvFile();
            await this.verifySetup();

            console.log('\n✅ 环境变量配置完成！');
            console.log('📝 请检查 .env.local 文件并确保所有值都正确。');

        } catch (error) {
            console.error('\n❌ 设置失败:', error.message);
            process.exit(1);
        } finally {
            rl.close();
        }
    }

    async checkExistingEnv() {
        if (fs.existsSync(this.envPath)) {
            const overwrite = await question('⚠️  .env.local 文件已存在，是否覆盖？ (y/N): ');
            if (overwrite.toLowerCase() !== 'y') {
                console.log('❌ 操作已取消');
                process.exit(0);
            }
        }
    }

    async collectEnvVars() {
        console.log('\n📋 请提供以下环境变量：\n');

        // 区块链配置
        console.log('🔗 区块链配置:');
        this.config.PRIVATE_KEY = await this.askPrivateKey('操作员私钥 (不带0x前缀)');
        this.config.OPERATOR_PRIVATE_KEY = await this.askPrivateKey('操作员私钥 (用于智能合约操作)');
        this.config.USER_PRIVATE_KEY = await this.askPrivateKey('用户私钥 (用于测试)');

        // RPC 配置
        this.config.AMOY_RPC_URL = await question('Amoy 测试网 RPC URL (默认: https://rpc-amoy.polygon.technology): ') || 'https://rpc-amoy.polygon.technology';
        this.config.POLYGON_RPC_URL = await question('Polygon 主网 RPC URL (默认: https://polygon-rpc.com): ') || 'https://polygon-rpc.com';

        // 合约地址
        console.log('\n📄 智能合约地址:');
        this.config.USDRWA_TOKEN_ADDRESS = await question('USDRWA Token 地址 (默认: 0x70FCc1BB5d752fC5Dfd80C63b59B493335709334): ') || '0x70FCc1BB5d752fC5Dfd80C63b59B493335709334';
        this.config.USDC_ADDRESS = await question('USDC 地址 (默认: 0xb5C3A98059C87987E481D319A89C364f5d5d370092): ') || '0xb5C3A98059C87987E481D319A89C364f5d5d370092';
        this.config.USDT_ADDRESS = await question('USDT 地址 (默认: 0xc2132D05D31c914a87C6611C10748AEb04B58e8F): ') || '0xc2132D05D31c914a87C6611C10748AEb04B58e8F';

        // API 配置
        console.log('\n🔐 API 配置:');
        this.config.JWT_SECRET = await this.askJwtSecret();
        this.config.ADMIN_API_KEY = await this.askApiKey('管理员 API 密钥');
        this.config.CRON_API_KEY = await this.askApiKey('Cron 任务 API 密钥');

        // 数据库配置
        console.log('\n🗄️  数据库配置:');
        this.config.DATABASE_URL = await question('数据库连接字符串: ');

        // 环境配置
        console.log('\n🌍 环境配置:');
        this.config.NODE_ENV = await question('环境类型 (development/test/production, 默认: development): ') || 'development';

        // 第三方服务
        console.log('\n🔧 第三方服务:');
        this.config.POLYGONSCAN_API_KEY = await question('PolygonScan API 密钥 (可选): ') || '';

        // 安全配置
        console.log('\n🛡️  安全配置:');
        this.config.ENCRYPTION_SALT = crypto.randomBytes(32).toString('hex');
        this.config.RATE_LIMIT_MAX = '100';
        this.config.RATE_LIMIT_WINDOW = '900000';

        // 日志配置
        this.config.LOG_LEVEL = 'info';
        this.config.LOG_FORMAT = 'json';
    }

    async askPrivateKey(prompt) {
        while (true) {
            const key = await question(`${prompt}: `);
            if (this.validatePrivateKey(key)) {
                return key;
            }
            console.log('❌ 私钥格式错误，请提供64个十六进制字符（不带0x前缀）');
        }
    }

    async askJwtSecret() {
        while (true) {
            const secret = await question('JWT 密钥 (至少32个字符): ');
            if (secret && secret.length >= 32) {
                return secret;
            }
            console.log('❌ JWT 密钥必须至少32个字符');
        }
    }

    async askApiKey(prompt) {
        while (true) {
            const key = await question(`${prompt}: `);
            if (key && key.trim()) {
                return key;
            }
            console.log('❌ API 密钥不能为空');
        }
    }

    validatePrivateKey(key) {
        if (!key) return false;
        const cleanKey = key.startsWith('0x') ? key.slice(2) : key;
        return cleanKey.length === 64 && /^[a-fA-F0-9]+$/.test(cleanKey);
    }

    async validateConfig() {
        console.log('\n🔍 验证配置...');

        const errors = [];

        if (!this.config.PRIVATE_KEY) errors.push('PRIVATE_KEY 未设置');
        if (!this.config.OPERATOR_PRIVATE_KEY) errors.push('OPERATOR_PRIVATE_KEY 未设置');
        if (!this.config.USER_PRIVATE_KEY) errors.push('USER_PRIVATE_KEY 未设置');
        if (!this.config.JWT_SECRET) errors.push('JWT_SECRET 未设置');
        if (!this.config.ADMIN_API_KEY) errors.push('ADMIN_API_KEY 未设置');
        if (!this.config.CRON_API_KEY) errors.push('CRON_API_KEY 未设置');
        if (!this.config.DATABASE_URL) errors.push('DATABASE_URL 未设置');

        if (errors.length > 0) {
            throw new Error('配置验证失败: ' + errors.join(', '));
        }

        console.log('✅ 配置验证通过');
    }

    async createEnvFile() {
        console.log('\n📝 创建环境文件...');

        const envContent = this.generateEnvContent();
        fs.writeFileSync(this.envPath, envContent);

        // 设置文件权限
        fs.chmodSync(this.envPath, 0o600);

        console.log(`✅ 环境文件已创建: ${this.envPath}`);
    }

    generateEnvContent() {
        let content = '# 环境变量配置文件\n';
        content += '# 此文件包含敏感信息，请勿提交到版本控制\n\n';

        content += '# ========== 区块链配置 ==========\n';
        content += `PRIVATE_KEY=${this.config.PRIVATE_KEY}\n`;
        content += `OPERATOR_PRIVATE_KEY=${this.config.OPERATOR_PRIVATE_KEY}\n`;
        content += `USER_PRIVATE_KEY=${this.config.USER_PRIVATE_KEY}\n`;
        content += `AMOY_RPC_URL=${this.config.AMOY_RPC_URL}\n`;
        content += `POLYGON_RPC_URL=${this.config.POLYGON_RPC_URL}\n\n`;

        content += '# ========== 智能合约地址 ==========\n';
        content += `USDRWA_TOKEN_ADDRESS=${this.config.USDRWA_TOKEN_ADDRESS}\n`;
        content += `USDC_ADDRESS=${this.config.USDC_ADDRESS}\n`;
        content += `USDT_ADDRESS=${this.config.USDT_ADDRESS}\n\n`;

        content += '# ========== API 配置 ==========\n';
        content += `JWT_SECRET=${this.config.JWT_SECRET}\n`;
        content += `ADMIN_API_KEY=${this.config.ADMIN_API_KEY}\n`;
        content += `CRON_API_KEY=${this.config.CRON_API_KEY}\n\n`;

        content += '# ========== 数据库配置 ==========\n';
        content += `DATABASE_URL=${this.config.DATABASE_URL}\n\n`;

        content += '# ========== 环境配置 ==========\n';
        content += `NODE_ENV=${this.config.NODE_ENV}\n\n`;

        content += '# ========== 第三方服务 ==========\n';
        content += `POLYGONSCAN_API_KEY=${this.config.POLYGONSCAN_API_KEY}\n\n`;

        content += '# ========== 安全配置 ==========\n';
        content += `ENCRYPTION_SALT=${this.config.ENCRYPTION_SALT}\n`;
        content += `RATE_LIMIT_MAX=${this.config.RATE_LIMIT_MAX}\n`;
        content += `RATE_LIMIT_WINDOW=${this.config.RATE_LIMIT_WINDOW}\n\n`;

        content += '# ========== 日志配置 ==========\n';
        content += `LOG_LEVEL=${this.config.LOG_LEVEL}\n`;
        content += `LOG_FORMAT=${this.config.LOG_FORMAT}\n`;

        return content;
    }

    async verifySetup() {
        console.log('\n🔍 验证设置...');

        if (!fs.existsSync(this.envPath)) {
            throw new Error('环境文件创建失败');
        }

        const envContent = fs.readFileSync(this.envPath, 'utf8');
        const requiredVars = [
            'PRIVATE_KEY', 'OPERATOR_PRIVATE_KEY', 'USER_PRIVATE_KEY',
            'JWT_SECRET', 'ADMIN_API_KEY', 'CRON_API_KEY', 'DATABASE_URL'
        ];

        for (const varName of requiredVars) {
            if (!envContent.includes(`${varName}=`)) {
                throw new Error(`环境变量 ${varName} 未正确设置`);
            }
        }

        console.log('✅ 环境变量设置验证通过');
    }
}

// 运行设置向导
if (require.main === module) {
    const setup = new EnvSetup();
    setup.run().catch(console.error);
}

module.exports = EnvSetup;
