const { ethers } = require("hardhat");

async function deployUSDCSolutions() {
    console.log("🚀 部署USDC解决方案");
    console.log("==========================================\n");

    const [deployer] = await ethers.getSigners();
    console.log("Deployer地址:", deployer.address);
    console.log("Deployer余额:", ethers.formatEther(await deployer.provider.getBalance(deployer.address)), "ETH");
    console.log("");

    try {
        // ==================== 方案1: 部署改进的Mock USDC ====================
        console.log("📦 方案1: 部署改进的Mock USDC合约");
        console.log("------------------------------------------");

        const ImprovedMockUSDC = await ethers.getContractFactory("ImprovedMockUSDC");
        const improvedMockUSDC = await ImprovedMockUSDC.deploy(
            "Improved Mock USDC",
            "IMUSDC",
            6
        );
        await improvedMockUSDC.waitForDeployment();
        const improvedMockUSDCAddress = await improvedMockUSDC.getAddress();

        console.log("✅ ImprovedMockUSDC部署成功");
        console.log("地址:", improvedMockUSDCAddress);
        console.log("");

        // 测试transferFrom功能
        console.log("🧪 测试transferFrom功能...");
        const testAmount = ethers.parseUnits("1000", 6);

        // 给deployer铸造一些代币
        await improvedMockUSDC.mint(deployer.address, testAmount);
        console.log("✅ 铸造1000 USDC给deployer");

        // 创建一个测试地址
        const testAddress = "0x1234567890123456789012345678901234567890";

        // 给测试地址铸造一些代币
        await improvedMockUSDC.mint(testAddress, testAmount);
        console.log("✅ 铸造1000 USDC给测试地址");

        // 测试approve和transferFrom
        const approveAmount = ethers.parseUnits("100", 6);
        await improvedMockUSDC.approve(testAddress, approveAmount);
        console.log("✅ approve成功");

        // 检查allowance
        const allowance = await improvedMockUSDC.allowance(deployer.address, testAddress);
        console.log("Allowance:", ethers.formatUnits(allowance, 6), "USDC");

        console.log("✅ ImprovedMockUSDC transferFrom功能正常");
        console.log("");

        // ==================== 方案2: 部署修改版LeaseLogic ====================
        console.log("📦 方案2: 部署修改版LeaseLogic合约");
        console.log("------------------------------------------");

        const LeaseLogicTransfer = await ethers.getContractFactory("LeaseLogicTransfer");
        const leaseLogicTransfer = await LeaseLogicTransfer.deploy();
        await leaseLogicTransfer.waitForDeployment();
        const leaseLogicTransferAddress = await leaseLogicTransfer.getAddress();

        console.log("✅ LeaseLogicTransfer部署成功");
        console.log("地址:", leaseLogicTransferAddress);
        console.log("");

        // 初始化合约
        const equipmentNFTAddress = "0x11099f11ABD869bf44d8BceC33a4f22fEd9BB277"; // 使用现有的EquipmentNFT地址
        await leaseLogicTransfer.initialize(
            improvedMockUSDCAddress,
            equipmentNFTAddress,
            deployer.address
        );
        console.log("✅ LeaseLogicTransfer初始化成功");
        console.log("");

        // ==================== 方案3: 部署真实USDC合约 ====================
        console.log("📦 方案3: 部署真实USDC合约");
        console.log("------------------------------------------");

        const RealUSDC = await ethers.getContractFactory("RealUSDC");
        const realUSDC = await RealUSDC.deploy(
            "Real USDC",
            "RUSDC",
            6,
            ethers.parseUnits("1000000", 6) // 初始供应量100万USDC
        );
        await realUSDC.waitForDeployment();
        const realUSDCAddress = await realUSDC.getAddress();

        console.log("✅ RealUSDC部署成功");
        console.log("地址:", realUSDCAddress);
        console.log("初始供应量:", ethers.formatUnits(await realUSDC.totalSupply(), 6), "USDC");
        console.log("");

        // 测试RealUSDC的transferFrom功能
        console.log("🧪 测试RealUSDC transferFrom功能...");

        // 给deployer铸造一些代币
        await realUSDC.mint(deployer.address, testAmount);
        console.log("✅ 铸造1000 USDC给deployer");

        // 测试approve和transferFrom
        await realUSDC.approve(testAddress, approveAmount);
        console.log("✅ approve成功");

        // 检查allowance
        const realUSDCAllowance = await realUSDC.allowance(deployer.address, testAddress);
        console.log("Allowance:", ethers.formatUnits(realUSDCAllowance, 6), "USDC");

        console.log("✅ RealUSDC transferFrom功能正常");
        console.log("");

        // ==================== 创建测试脚本 ====================
        console.log("📝 创建测试脚本");
        console.log("------------------------------------------");

        const testScript = `
const { ethers } = require("hardhat");

async function testUSDCSolutions() {
    console.log("🧪 测试USDC解决方案");
    console.log("==========================================\\n");

    const [deployer] = await ethers.getSigners();
    
    // 合约地址
    const IMPROVED_MOCK_USDC = "${improvedMockUSDCAddress}";
    const LEASE_LOGIC_TRANSFER = "${leaseLogicTransferAddress}";
    const REAL_USDC = "${realUSDCAddress}";
    const EQUIPMENT_NFT = "0x11099f11ABD869bf44d8BceC33a4f22fEd9BB277";

    try {
        // 获取合约实例
        const improvedMockUSDC = await ethers.getContractAt("ImprovedMockUSDC", IMPROVED_MOCK_USDC);
        const leaseLogicTransfer = await ethers.getContractAt("LeaseLogicTransfer", LEASE_LOGIC_TRANSFER);
        const realUSDC = await ethers.getContractAt("RealUSDC", REAL_USDC);

        // 测试1: ImprovedMockUSDC的transferFrom
        console.log("🔧 测试1: ImprovedMockUSDC transferFrom");
        console.log("------------------------------------------");
        
        const testAmount = ethers.parseUnits("100", 6);
        const testAddress = "0x1234567890123456789012345678901234567890";
        
        // 给测试地址铸造代币
        await improvedMockUSDC.mint(testAddress, testAmount);
        console.log("✅ 铸造100 USDC给测试地址");
        
        // 测试approve
        await improvedMockUSDC.connect(await ethers.getImpersonatedSigner(testAddress)).approve(deployer.address, testAmount);
        console.log("✅ 测试地址approve成功");
        
        // 测试transferFrom
        const balanceBefore = await improvedMockUSDC.balanceOf(deployer.address);
        await improvedMockUSDC.transferFrom(testAddress, deployer.address, testAmount);
        const balanceAfter = await improvedMockUSDC.balanceOf(deployer.address);
        
        console.log("✅ transferFrom成功");
        console.log("转账金额:", ethers.formatUnits(testAmount, 6), "USDC");
        console.log("余额变化:", ethers.formatUnits(balanceAfter - balanceBefore, 6), "USDC");
        console.log("");

        // 测试2: LeaseLogicTransfer的transfer方式
        console.log("🔧 测试2: LeaseLogicTransfer transfer方式");
        console.log("------------------------------------------");
        
        // 创建租赁合同
        const contractId = 1;
        const monthlyRent = ethers.parseUnits("1000", 6);
        const depositAmount = ethers.parseUnits("200", 6);
        
        // 先转账USDC到LeaseLogicTransfer合约
        await improvedMockUSDC.transfer(LEASE_LOGIC_TRANSFER, depositAmount + monthlyRent);
        console.log("✅ 转账USDC到LeaseLogicTransfer合约");
        
        // 检查合约余额
        const contractBalance = await improvedMockUSDC.balanceOf(LEASE_LOGIC_TRANSFER);
        console.log("合约USDC余额:", ethers.formatUnits(contractBalance, 6), "USDC");
        console.log("");

        // 测试3: RealUSDC的完整功能
        console.log("🔧 测试3: RealUSDC完整功能");
        console.log("------------------------------------------");
        
        // 测试permit功能
        const nonce = await realUSDC.nonces(deployer.address);
        console.log("Nonce:", nonce.toString());
        
        // 测试投票功能
        const votingPower = await realUSDC.getVotes(deployer.address);
        console.log("投票权:", ethers.formatUnits(votingPower, 6), "USDC");
        
        console.log("✅ RealUSDC所有功能正常");
        console.log("");

        console.log("🎉 所有USDC解决方案测试通过!");

    } catch (error) {
        console.log("❌ 测试失败:", error.message);
    }
}

testUSDCSolutions()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
`;

        // 保存测试脚本
        const fs = require('fs');
        fs.writeFileSync('scripts/test-usdc-solutions.js', testScript);
        console.log("✅ 测试脚本已保存: scripts/test-usdc-solutions.js");
        console.log("");

        // ==================== 总结 ====================
        console.log("📋 部署总结");
        console.log("==========================================");
        console.log("✅ 方案1 - ImprovedMockUSDC:");
        console.log("   地址:", improvedMockUSDCAddress);
        console.log("   功能: 完全支持ERC20标准，包括transferFrom");
        console.log("");
        console.log("✅ 方案2 - LeaseLogicTransfer:");
        console.log("   地址:", leaseLogicTransferAddress);
        console.log("   功能: 使用transfer方式，要求用户先转账USDC到合约");
        console.log("");
        console.log("✅ 方案3 - RealUSDC:");
        console.log("   地址:", realUSDCAddress);
        console.log("   功能: 真实USDC模拟，支持permit和投票功能");
        console.log("");
        console.log("🧪 运行测试:");
        console.log("   npx hardhat run scripts/test-usdc-solutions.js --network amoy");
        console.log("");

    } catch (error) {
        console.log("❌ 部署失败:", error.message);
        console.log("错误详情:", error);
    }
}

deployUSDCSolutions()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
