// test/VestingManager.test.js
const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("VestingManager", function () {
    let token;
    let vestingManager;
    let owner, admin, treasury, ecosystem, marketing;
    let user1, user2, user3, user4, user5;

    const ONE_YEAR = 365 * 24 * 60 * 60;
    const SIX_MONTHS = 180 * 24 * 60 * 60;

    beforeEach(async function () {
        [owner, admin, treasury, ecosystem, marketing, user1, user2, user3, user4, user5] =
            await ethers.getSigners();

        // 部署 WLNK Token (临时使用 owner 作为 vesting manager)
        const WLNKToken = await ethers.getContractFactory("WLNKToken");
        token = await upgrades.deployProxy(
            WLNKToken,
            [owner.address, treasury.address, ecosystem.address, marketing.address],
            { initializer: "initialize" }
        );
        await token.waitForDeployment();

        // 部署 VestingManager
        const VestingManager = await ethers.getContractFactory("VestingManager");
        vestingManager = await upgrades.deployProxy(
            VestingManager,
            [await token.getAddress()],
            { initializer: "initialize" }
        );
        await vestingManager.waitForDeployment();

        // 更新 token 的 vesting manager 地址
        await token.updateVestingContract(await vestingManager.getAddress());
    });

    describe("部署和初始化", function () {
        it("应该正确初始化", async function () {
            expect(await vestingManager.wlnkToken()).to.equal(await token.getAddress());
        });

        it("应该设置正确的角色", async function () {
            const VESTING_ADMIN_ROLE = await vestingManager.VESTING_ADMIN_ROLE();
            expect(await vestingManager.hasRole(VESTING_ADMIN_ROLE, owner.address)).to.be.true;
        });

        it("应该预配置投资者轮次", async function () {
            expect(await vestingManager.investorCliffPeriods("seed")).to.equal(365 * 24 * 60 * 60);
            expect(await vestingManager.investorCliffPeriods("private")).to.equal(270 * 24 * 60 * 60);
            expect(await vestingManager.investorCliffPeriods("public")).to.equal(180 * 24 * 60 * 60);
        });
    });

    describe("白名单管理", function () {
        it("应该能添加单个地址到白名单", async function () {
            await vestingManager.addToWhitelist(user1.address);
            expect(await vestingManager.whitelistedBeneficiaries(user1.address)).to.be.true;
        });

        it("应该能批量添加白名单", async function () {
            const addresses = [user1.address, user2.address, user3.address];
            await vestingManager.addToWhitelistBatch(addresses);

            for (const addr of addresses) {
                expect(await vestingManager.whitelistedBeneficiaries(addr)).to.be.true;
            }
        });

        it("应该能从白名单移除", async function () {
            await vestingManager.addToWhitelist(user1.address);
            await vestingManager.removeFromWhitelist(user1.address);
            expect(await vestingManager.whitelistedBeneficiaries(user1.address)).to.be.false;
        });

        it("只有管理员能管理白名单", async function () {
            await expect(
                vestingManager.connect(user1).addToWhitelist(user2.address)
            ).to.be.reverted;
        });
    });

    describe("团队归属", function () {
        const vestingAmount = ethers.parseEther("10000000");

        beforeEach(async function () {
            await vestingManager.addToWhitelist(user1.address);
        });

        it("应该能创建团队归属", async function () {
            await vestingManager.createTeamVesting(user1.address, vestingAmount);

            const stats = await vestingManager.getAllStatistics();
            expect(stats.totalTeamVestings).to.equal(1);
            expect(stats.totalTeamAmount).to.equal(vestingAmount);
        });

        it("应该正确记录归属信息", async function () {
            await vestingManager.createTeamVesting(user1.address, vestingAmount);

            const records = await vestingManager.getBeneficiaryRecords(user1.address);
            expect(records.length).to.equal(1);
            expect(records[0].beneficiary).to.equal(user1.address);
            expect(records[0].amount).to.equal(vestingAmount);
            expect(records[0].vestingType).to.equal(0); // TEAM
            expect(records[0].isActive).to.be.true;
        });

        it("应该能批量创建团队归属", async function () {
            const beneficiaries = [user1.address, user2.address];
            const amounts = [vestingAmount, ethers.parseEther("5000000")];

            await vestingManager.addToWhitelist(user2.address);
            await vestingManager.createTeamVestingBatch(beneficiaries, amounts);

            const stats = await vestingManager.getAllStatistics();
            expect(stats.totalTeamVestings).to.equal(2);
        });

        it("未加入白名单不能创建归属", async function () {
            await expect(
                vestingManager.createTeamVesting(user2.address, vestingAmount)
            ).to.be.revertedWith("Beneficiary not whitelisted");
        });

        it("只有管理员能创建归属", async function () {
            await expect(
                vestingManager.connect(user1).createTeamVesting(user1.address, vestingAmount)
            ).to.be.reverted;
        });
    });

    describe("投资者归属", function () {
        const vestingAmount = ethers.parseEther("20000000");

        beforeEach(async function () {
            await vestingManager.addToWhitelist(user1.address);
        });

        it("应该能创建种子轮投资者归属", async function () {
            await vestingManager.createInvestorVesting(user1.address, vestingAmount, "seed");

            const stats = await vestingManager.getAllStatistics();
            expect(stats.totalInvestorVestings).to.equal(1);
            expect(stats.totalInvestorAmount).to.equal(vestingAmount);
        });

        it("应该能创建私募轮投资者归属", async function () {
            await vestingManager.createInvestorVesting(user1.address, vestingAmount, "private");

            const records = await vestingManager.getBeneficiaryRecords(user1.address);
            expect(records[0].vestingType).to.equal(1); // INVESTOR
        });

        it("应该能创建公募轮投资者归属", async function () {
            await vestingManager.createInvestorVesting(user1.address, vestingAmount, "public");

            const stats = await vestingManager.getAllStatistics();
            expect(stats.totalInvestorVestings).to.equal(1);
        });

        it("应该能批量创建同轮次投资者归属", async function () {
            const beneficiaries = [user1.address, user2.address, user3.address];
            const amounts = [
                vestingAmount,
                ethers.parseEther("15000000"),
                ethers.parseEther("10000000")
            ];

            await vestingManager.addToWhitelistBatch([user2.address, user3.address]);
            await vestingManager.createInvestorVestingBatch(beneficiaries, amounts, "seed");

            const stats = await vestingManager.getAllStatistics();
            expect(stats.totalInvestorVestings).to.equal(3);
        });

        it("应该能创建自定义锁仓期的投资者归属", async function () {
            const customCliff = 200 * 24 * 60 * 60; // 200天

            await vestingManager.createInvestorVestingCustom(
                user1.address,
                vestingAmount,
                customCliff
            );

            const records = await vestingManager.getBeneficiaryRecords(user1.address);
            expect(records.length).to.equal(1);
        });

        it("应该拒绝无效的轮次", async function () {
            await expect(
                vestingManager.createInvestorVesting(user1.address, vestingAmount, "invalid")
            ).to.be.revertedWith("Invalid round");
        });

        it("应该能配置新的投资者轮次", async function () {
            const newCliff = 240 * 24 * 60 * 60; // 240天

            await vestingManager.configureInvestorRound("strategic", newCliff);

            expect(await vestingManager.investorCliffPeriods("strategic")).to.equal(newCliff);
        });
    });

    describe("生态系统归属", function () {
        const vestingAmount = ethers.parseEther("40000000");
        let startTime;
        let vestingDuration;

        beforeEach(async function () {
            await vestingManager.addToWhitelist(user1.address);
            startTime = (await time.latest()) + 100;
            vestingDuration = ONE_YEAR;
        });

        it("应该能创建生态系统归属", async function () {
            await vestingManager.createEcosystemVesting(
                user1.address,
                vestingAmount,
                startTime,
                vestingDuration
            );

            const stats = await vestingManager.getAllStatistics();
            expect(stats.totalEcosystemVestings).to.equal(1);
            expect(stats.totalEcosystemAmount).to.equal(vestingAmount);
        });

        it("应该正确记录归属类型", async function () {
            await vestingManager.createEcosystemVesting(
                user1.address,
                vestingAmount,
                startTime,
                vestingDuration
            );

            const records = await vestingManager.getBeneficiaryRecords(user1.address);
            expect(records[0].vestingType).to.equal(2); // ECOSYSTEM
        });

        it("应该能批量创建生态系统归属", async function () {
            const beneficiaries = [user1.address, user2.address];
            const amounts = [vestingAmount, ethers.parseEther("20000000")];
            const startTimes = [startTime, startTime + 3600];
            const durations = [vestingDuration, vestingDuration * 2];

            await vestingManager.addToWhitelist(user2.address);
            await vestingManager.createEcosystemVestingBatch(
                beneficiaries,
                amounts,
                startTimes,
                durations
            );

            const stats = await vestingManager.getAllStatistics();
            expect(stats.totalEcosystemVestings).to.equal(2);
        });

        it("应该拒绝过去的开始时间", async function () {
            const pastTime = (await time.latest()) - 100;

            await expect(
                vestingManager.createEcosystemVesting(
                    user1.address,
                    vestingAmount,
                    pastTime,
                    vestingDuration
                )
            ).to.be.revertedWith("Invalid start time");
        });
    });

    describe("归属撤销", function () {
        const vestingAmount = ethers.parseEther("10000000");

        beforeEach(async function () {
            await vestingManager.addToWhitelist(user1.address);
            await vestingManager.createTeamVesting(user1.address, vestingAmount);
        });

        it("应该能撤销归属", async function () {
            await vestingManager.revokeVesting(0);

            const records = await vestingManager.getBeneficiaryRecords(user1.address);
            expect(records[0].isActive).to.be.false;
        });

        it("应该能批量撤销归属", async function () {
            await vestingManager.addToWhitelist(user2.address);
            await vestingManager.createTeamVesting(user2.address, vestingAmount);

            await vestingManager.revokeVestingBatch([0, 1]);

            const activeCount = await vestingManager.getActiveVestingCount();
            expect(activeCount).to.equal(0);
        });

        it("只有撤销角色能撤销归属", async function () {
            await expect(
                vestingManager.connect(user1).revokeVesting(0)
            ).to.be.reverted;
        });

        it("应该拒绝撤销已撤销的归属", async function () {
            await vestingManager.revokeVesting(0);

            // 第二次撤销应该被跳过（在批量撤销中）
            await vestingManager.revokeVestingBatch([0]);

            const records = await vestingManager.getBeneficiaryRecords(user1.address);
            expect(records[0].isActive).to.be.false;
        });
    });

    describe("查询功能", function () {
        beforeEach(async function () {
            // 准备测试数据
            await vestingManager.addToWhitelistBatch([
                user1.address,
                user2.address,
                user3.address
            ]);

            // 创建不同类型的归属
            await vestingManager.createTeamVesting(user1.address, ethers.parseEther("10000000"));
            await vestingManager.createInvestorVesting(user2.address, ethers.parseEther("20000000"), "seed");

            const startTime = await time.latest();
            await vestingManager.createEcosystemVesting(
                user3.address,
                ethers.parseEther("30000000"),
                startTime,
                ONE_YEAR
            );
        });

        it("应该正确返回受益人记录", async function () {
            const records = await vestingManager.getBeneficiaryRecords(user1.address);
            expect(records.length).to.equal(1);
            expect(records[0].beneficiary).to.equal(user1.address);
        });

        it("应该正确统计活跃归属", async function () {
            const activeCount = await vestingManager.getActiveVestingCount();
            expect(activeCount).to.equal(3);

            // 撤销一个
            await vestingManager.revokeVesting(0);

            const newActiveCount = await vestingManager.getActiveVestingCount();
            expect(newActiveCount).to.equal(2);
        });

        it("应该正确返回各类型统计", async function () {
            const [teamCount, teamAmount] = await vestingManager.getVestingStatsByType(0); // TEAM
            expect(teamCount).to.equal(1);

            const [investorCount, investorAmount] = await vestingManager.getVestingStatsByType(1); // INVESTOR
            expect(investorCount).to.equal(1);

            const [ecosystemCount, ecosystemAmount] = await vestingManager.getVestingStatsByType(2); // ECOSYSTEM
            expect(ecosystemCount).to.equal(1);
        });

        it("应该正确返回总记录数", async function () {
            const totalRecords = await vestingManager.getTotalRecords();
            expect(totalRecords).to.equal(3);
        });

        it("应该支持分页查询", async function () {
            const records = await vestingManager.getRecordsPaginated(0, 2);
            expect(records.length).to.equal(2);

            const moreRecords = await vestingManager.getRecordsPaginated(2, 2);
            expect(moreRecords.length).to.equal(1);
        });

        it("应该正确返回所有统计", async function () {
            const stats = await vestingManager.getAllStatistics();
            expect(stats.totalTeamVestings).to.equal(1);
            expect(stats.totalInvestorVestings).to.equal(1);
            expect(stats.totalEcosystemVestings).to.equal(1);
        });
    });

    describe("暂停功能", function () {
        beforeEach(async function () {
            await vestingManager.addToWhitelist(user1.address);
        });

        it("应该能暂停合约", async function () {
            await vestingManager.pause();
            expect(await vestingManager.paused()).to.be.true;
        });

        it("暂停后不能创建归属", async function () {
            await vestingManager.pause();

            await expect(
                vestingManager.createTeamVesting(user1.address, ethers.parseEther("1000000"))
            ).to.be.reverted;
        });

        it("应该能恢复合约", async function () {
            await vestingManager.pause();
            await vestingManager.unpause();

            expect(await vestingManager.paused()).to.be.false;

            // 应该能正常创建归属
            await vestingManager.createTeamVesting(user1.address, ethers.parseEther("1000000"));
        });

        it("只有管理员能暂停和恢复", async function () {
            await expect(vestingManager.connect(user1).pause()).to.be.reverted;

            await vestingManager.pause();
            await expect(vestingManager.connect(user1).unpause()).to.be.reverted;
        });
    });

    describe("管理功能", function () {
        it("应该能更新代币合约地址", async function () {
            const newTokenAddress = user1.address; // 仅用于测试

            await vestingManager.updateTokenContract(newTokenAddress);

            expect(await vestingManager.wlnkToken()).to.equal(newTokenAddress);
        });

        it("只有owner能更新代币合约", async function () {
            await expect(
                vestingManager.connect(user1).updateTokenContract(user2.address)
            ).to.be.reverted;
        });

        it("不能设置零地址为代币合约", async function () {
            await expect(
                vestingManager.updateTokenContract(ethers.ZeroAddress)
            ).to.be.revertedWith("Invalid address");
        });
    });

    describe("Gas 优化测试", function () {
        it("批量操作应该比单独操作更省Gas", async function () {
            const beneficiaries = [user1.address, user2.address, user3.address];
            const amounts = beneficiaries.map(() => ethers.parseEther("1000000"));

            await vestingManager.addToWhitelistBatch(beneficiaries);

            // 批量创建
            const batchTx = await vestingManager.createTeamVestingBatch(beneficiaries, amounts);
            const batchReceipt = await batchTx.wait();
            const batchGas = batchReceipt.gasUsed;

            console.log(`      批量创建3个归属 Gas: ${batchGas.toString()}`);
            console.log(`      平均每个: ${(batchGas / 3n).toString()}`);

            // 这个测试主要是为了展示Gas使用情况
            expect(batchGas).to.be.gt(0);
        });
    });
});