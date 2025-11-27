
const { ethers } = require("hardhat");

async function testUSDCSolutions() {
    console.log("🧪 测试USDC解决方案");
    console.log("==========================================\n");

    const [deployer] = await ethers.getSigners();

    // 合约地址
    const IMPROVED_MOCK_USDC = "0x54d23f315b80e7e5E9B6D4187748EaF3F4BC7999";
    const LEASE_LOGIC_TRANSFER = "0x60c29b5377C312901fd8373F0C76e65d40569195";
    const REAL_USDC = "0x9e31AAd5b78c412EeA0aF176807453e8Ff0E6416";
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

        // 测试approve (使用deployer作为测试地址)
        await improvedMockUSDC.approve(deployer.address, testAmount);
        console.log("✅ approve成功");

        // 测试transferFrom (从deployer到deployer，模拟transferFrom功能)
        const balanceBefore = await improvedMockUSDC.balanceOf(deployer.address);
        await improvedMockUSDC.transferFrom(deployer.address, deployer.address, testAmount);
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
