// test/USDRWAToken.test.js
const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");

describe("USDRWAToken", function () {
    let usdrwaToken;
    let mockUsdc;
    let owner, user1, user2, platformPrivate, platformPublic;

    const INITIAL_USDC = ethers.parseUnits("1000000", 6); // 100万 USDC
    const MINT_AMOUNT = ethers.parseUnits("1000", 6); // 1000 USDC

    beforeEach(async function () {
        [owner, user1, user2, platformPrivate, platformPublic] = await ethers.getSigners();

        // 部署 Mock USDC
        const MockUSDC = await ethers.getContractFactory("MockUSDC");
        mockUsdc = await MockUSDC.deploy("USD Coin", "USDC", 6);
        await mockUsdc.waitForDeployment();

        // 给测试账户铸造 USDC
        await mockUsdc.mint(user1.address, INITIAL_USDC);
        await mockUsdc.mint(user2.address, INITIAL_USDC);

        // 部署 USDRWAToken
        const USDRWAToken = await ethers.getContractFactory("USDRWAToken");
        usdrwaToken = await upgrades.deployProxy(
            USDRWAToken,
            [await mockUsdc.getAddress(), platformPrivate.address, platformPublic.address],
            { initializer: "initialize" }
        );
        await usdrwaToken.waitForDeployment();
    });

    describe("部署和初始化", function () {
        it("应该正确设置代币信息", async function () {
            expect(await usdrwaToken.name()).to.equal("USD Real World Asset");
            expect(await usdrwaToken.symbol()).to.equal("USDRWA");
            expect(await usdrwaToken.decimals()).to.equal(18);
        });

        it("应该正确设置所有者", async function () {
            expect(await usdrwaToken.owner()).to.equal(owner.address);
        });

        it("应该正确设置平台账户", async function () {
            expect(await usdrwaToken.platformPrivateAccount()).to.equal(platformPrivate.address);
            expect(await usdrwaToken.platformPublicAccount()).to.equal(platformPublic.address);
        });

        it("应该正确设置 USDC 地址", async function () {
            expect(await usdrwaToken.usdcToken()).to.equal(await mockUsdc.getAddress());
        });

        it("应该正确设置手续费率", async function () {
            expect(await usdrwaToken.MINT_FEE_RATE()).to.equal(100); // 1%
            expect(await usdrwaToken.BASIS_POINTS()).to.equal(10000);
        });
    });

    describe("铸造 USDRWA", function () {
        beforeEach(async function () {
            // 授权 USDC
            await mockUsdc.connect(user1).approve(await usdrwaToken.getAddress(), MINT_AMOUNT);
        });

        it("应该成功铸造 USDRWA", async function () {
            const fee = (MINT_AMOUNT * 100n) / 10000n;
            const expectedUSDRWA = MINT_AMOUNT - fee;

            await expect(usdrwaToken.connect(user1).mintUSDRWA(MINT_AMOUNT))
                .to.emit(usdrwaToken, "USDRWAMinted")
                .withArgs(user1.address, MINT_AMOUNT, expectedUSDRWA, fee);

            expect(await usdrwaToken.balanceOf(user1.address)).to.equal(expectedUSDRWA);
        });

        it("应该正确分配手续费", async function () {
            const fee = (MINT_AMOUNT * 100n) / 10000n;
            const investmentAmount = MINT_AMOUNT - fee;

            const privateBalanceBefore = await mockUsdc.balanceOf(platformPrivate.address);
            const publicBalanceBefore = await mockUsdc.balanceOf(platformPublic.address);

            await usdrwaToken.connect(user1).mintUSDRWA(MINT_AMOUNT);

            const privateBalanceAfter = await mockUsdc.balanceOf(platformPrivate.address);
            const publicBalanceAfter = await mockUsdc.balanceOf(platformPublic.address);

            expect(privateBalanceAfter - privateBalanceBefore).to.equal(fee);
            expect(publicBalanceAfter - publicBalanceBefore).to.equal(investmentAmount);
        });

        it("应该正确更新用户投资记录", async function () {
            const fee = (MINT_AMOUNT * 100n) / 10000n;
            const expectedUSDRWA = MINT_AMOUNT - fee;

            await usdrwaToken.connect(user1).mintUSDRWA(MINT_AMOUNT);

            const info = await usdrwaToken.getUserInvestmentInfo(user1.address);
            expect(info.investmentAmount).to.equal(expectedUSDRWA);
            expect(info.currentBalance).to.equal(expectedUSDRWA);
            expect(info.mintTimestamp).to.be.gt(0);
        });

        it("应该拒绝零金额铸造", async function () {
            await expect(usdrwaToken.connect(user1).mintUSDRWA(0))
                .to.be.revertedWith("Amount must be greater than 0");
        });

        it("应该拒绝余额不足的铸造", async function () {
            const tooMuch = INITIAL_USDC + 1n;
            await mockUsdc.connect(user1).approve(await usdrwaToken.getAddress(), tooMuch);

            await expect(usdrwaToken.connect(user1).mintUSDRWA(tooMuch))
                .to.be.revertedWith("Insufficient USDC balance");
        });

        it("应该拒绝授权不足的铸造", async function () {
            const lessAmount = MINT_AMOUNT - 1n;
            await mockUsdc.connect(user1).approve(await usdrwaToken.getAddress(), lessAmount);

            await expect(usdrwaToken.connect(user1).mintUSDRWA(MINT_AMOUNT))
                .to.be.revertedWith("Insufficient USDC allowance");
        });
    });

    describe("销毁 USDRWA", function () {
        const BURN_AMOUNT = ethers.parseEther("990"); // 990 USDRWA (对应1000 USDC - 1%手续费)

        beforeEach(async function () {
            // 先铸造一些 USDRWA
            await mockUsdc.connect(user1).approve(await usdrwaToken.getAddress(), MINT_AMOUNT);
            await usdrwaToken.connect(user1).mintUSDRWA(MINT_AMOUNT);
        });

        it("应该拒绝未设置 TreasuryManager 的销毁", async function () {
            await expect(usdrwaToken.connect(user1).burnUSDRWA(BURN_AMOUNT))
                .to.be.revertedWith("Treasury manager not set");
        });

        it("应该拒绝零金额销毁", async function () {
            await expect(usdrwaToken.connect(user1).burnUSDRWA(0))
                .to.be.revertedWith("Amount must be greater than 0");
        });

        it("应该拒绝余额不足的销毁", async function () {
            const tooMuch = (await usdrwaToken.balanceOf(user1.address)) + 1n;

            await expect(usdrwaToken.connect(user1).burnUSDRWA(tooMuch))
                .to.be.revertedWith("Insufficient USDRWA balance");
        });
    });

    describe("暂停功能", function () {
        it("应该允许 PAUSER 暂停合约", async function () {
            await usdrwaToken.pause();
            expect(await usdrwaToken.paused()).to.be.true;
        });

        it("应该允许 PAUSER 恢复合约", async function () {
            await usdrwaToken.pause();
            await usdrwaToken.unpause();
            expect(await usdrwaToken.paused()).to.be.false;
        });

        it("暂停后应该拒绝铸造", async function () {
            await usdrwaToken.pause();
            await mockUsdc.connect(user1).approve(await usdrwaToken.getAddress(), MINT_AMOUNT);

            await expect(usdrwaToken.connect(user1).mintUSDRWA(MINT_AMOUNT))
                .to.be.revertedWithCustomError(usdrwaToken, "EnforcedPause");
        });

        it("应该拒绝非 PAUSER 暂停", async function () {
            await expect(usdrwaToken.connect(user1).pause())
                .to.be.reverted;
        });
    });

    describe("角色管理", function () {
        it("所有者应该拥有所有角色", async function () {
            const MINTER_ROLE = await usdrwaToken.MINTER_ROLE();
            const BURNER_ROLE = await usdrwaToken.BURNER_ROLE();
            const PAUSER_ROLE = await usdrwaToken.PAUSER_ROLE();

            expect(await usdrwaToken.hasRole(MINTER_ROLE, owner.address)).to.be.true;
            expect(await usdrwaToken.hasRole(BURNER_ROLE, owner.address)).to.be.true;
            expect(await usdrwaToken.hasRole(PAUSER_ROLE, owner.address)).to.be.true;
        });

        it("应该允许授予角色", async function () {
            const MINTER_ROLE = await usdrwaToken.MINTER_ROLE();
            await usdrwaToken.grantRole(MINTER_ROLE, user1.address);

            expect(await usdrwaToken.hasRole(MINTER_ROLE, user1.address)).to.be.true;
        });

        it("MINTER 应该能够铸造", async function () {
            const MINTER_ROLE = await usdrwaToken.MINTER_ROLE();
            await usdrwaToken.grantRole(MINTER_ROLE, user1.address);

            const mintAmount = ethers.parseEther("100");
            await usdrwaToken.connect(user1).mint(user2.address, mintAmount);

            expect(await usdrwaToken.balanceOf(user2.address)).to.equal(mintAmount);
        });
    });

    describe("管理员函数", function () {
        it("应该允许所有者设置 TreasuryManager", async function () {
            await usdrwaToken.setTreasuryManager(user1.address);
            expect(await usdrwaToken.treasuryManager()).to.equal(user1.address);
        });

        it("应该拒绝非所有者设置 TreasuryManager", async function () {
            await expect(usdrwaToken.connect(user1).setTreasuryManager(user2.address))
                .to.be.reverted;
        });

        it("应该允许所有者更新平台账户", async function () {
            await usdrwaToken.setPlatformAccounts(user1.address, user2.address);

            expect(await usdrwaToken.platformPrivateAccount()).to.equal(user1.address);
            expect(await usdrwaToken.platformPublicAccount()).to.equal(user2.address);
        });
    });

    describe("统计数据", function () {
        it("应该正确跟踪总铸造量", async function () {
            await mockUsdc.connect(user1).approve(await usdrwaToken.getAddress(), MINT_AMOUNT);
            await usdrwaToken.connect(user1).mintUSDRWA(MINT_AMOUNT);

            const fee = (MINT_AMOUNT * 100n) / 10000n;
            const expectedUSDRWA = MINT_AMOUNT - fee;

            expect(await usdrwaToken.totalMinted()).to.equal(expectedUSDRWA);
        });

        it("应该正确跟踪累计手续费", async function () {
            await mockUsdc.connect(user1).approve(await usdrwaToken.getAddress(), MINT_AMOUNT);
            await usdrwaToken.connect(user1).mintUSDRWA(MINT_AMOUNT);

            const expectedFee = (MINT_AMOUNT * 100n) / 10000n;
            expect(await usdrwaToken.totalFeesCollected()).to.equal(expectedFee);
        });
    });

    describe("升级测试", function () {
        it("应该保持升级后的状态", async function () {
            // 铸造一些代币
            await mockUsdc.connect(user1).approve(await usdrwaToken.getAddress(), MINT_AMOUNT);
            await usdrwaToken.connect(user1).mintUSDRWA(MINT_AMOUNT);

            const balanceBefore = await usdrwaToken.balanceOf(user1.address);

            // 升级合约
            const USDRWATokenV2 = await ethers.getContractFactory("USDRWAToken");
            const upgraded = await upgrades.upgradeProxy(await usdrwaToken.getAddress(), USDRWATokenV2);

            // 验证状态保持
            expect(await upgraded.balanceOf(user1.address)).to.equal(balanceBefore);
            expect(await upgraded.owner()).to.equal(owner.address);
        });
    });
});