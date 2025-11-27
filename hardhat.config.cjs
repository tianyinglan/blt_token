// hardhat.config.cjs
require("@nomicfoundation/hardhat-ethers");
require("@nomicfoundation/hardhat-verify");
require("@openzeppelin/hardhat-upgrades");
require("hardhat-gas-reporter");
require("hardhat-contract-sizer");
require("dotenv").config();

const PRIVATE_KEY = process.env.PRIVATE_KEY || "";
const POLYGONSCAN_API_KEY = process.env.POLYGONSCAN_API_KEY || "";
const POLYGON_RPC_URL = process.env.POLYGON_RPC_URL || "https://polygon-rpc.com";
const AMOY_RPC_URL = process.env.AMOY_RPC_URL || "https://polygon-amoy.blockpi.network/v1/rpc/public";

module.exports = {
  solidity: {
    version: "0.8.28",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200  // 增加 runs 可能帮助减少部署时的 gas
      },
      viaIR: true,  // 必须启用以避免 Stack too deep 错误
      evmVersion: "cancun"
    }
  },
  networks: {
    // Polygon 主网
    polygon: {
      url: POLYGON_RPC_URL,
      chainId: 137,
      accounts: PRIVATE_KEY ? [PRIVATE_KEY] : [],
      // Gas 价格会在部署脚本中动态设置（2x当前价格）
      timeout: 1200000, // 20分钟超时
      httpHeaders: {
        "User-Agent": "Hardhat"
      },
      // 添加重试机制
      confirmations: 2, // 等待2个确认
      skipDryRun: true  // 跳过模拟运行，直接部署
    },
    // Polygon Amoy 测试网 (新版测试网)
    amoy: {
      url: AMOY_RPC_URL,
      chainId: 80002,
      accounts: PRIVATE_KEY ? [PRIVATE_KEY] : [],
      timeout: 300000, // 5分钟超时
      httpHeaders: {
        "User-Agent": "Hardhat"
      },
      gas: 2100000,
      gasPrice: 20000000000, // 20 gwei
    },
    // 本地测试网络
    localhost: {
      url: "http://127.0.0.1:8545",
      chainId: 31337,
      timeout: 300000,
      mining: {
        auto: true,        // 自动挖矿
        interval: 0        // 立即挖矿，不等待
      }
    },
    hardhat: {
      chainId: 31337,
      timeout: 300000,
      mining: {
        auto: true,        // 自动挖矿
        interval: 0        // 立即挖矿，不等待
      }
    }
  },
  etherscan: {
    apiKey: POLYGONSCAN_API_KEY,
    customChains: [
      {
        network: "polygonAmoy",
        chainId: 80002,
        urls: {
          apiURL: "https://api-amoy.polygonscan.com/api",
          browserURL: "https://amoy.polygonscan.com"
        }
      }
    ]
  },
  sourcify: {
    enabled: true
  },
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts"
  },
  mocha: {
    timeout: 200000
  }
};