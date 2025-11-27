// scripts/yield-distribution-service.ts
/**
 * Yield Distribution Service
 *
 * 功能：
 * 1. 监听 TreasuryManager 的 RentDistributed 事件
 * 2. 当租金进入 Yield Pool 时，计算时间加权分配
 * 3. 将收益记录到 yield_distributions 表
 * 4. 更新用户的收益余额
 */

import { prisma } from '../frontend/lib/prisma';
import { treasuryService } from '../frontend/lib/treasury-service';

interface InvestorWeight {
    userId: string;
    investmentAmount: number;
    daysInvested: number;
    weight: number;
}

class YieldDistributionService {
    private isRunning: boolean = false;

    constructor() {
        console.log('[Yield Distribution Service] Initialized');
    }

    /**
     * 启动服务 - 监听租金分配事件
     */
    start() {
        if (this.isRunning) {
            console.log('[Yield Distribution Service] Already running');
            return;
        }

        this.isRunning = true;
        console.log('[Yield Distribution Service] Starting event listener...');

        // 监听 RentDistributed 事件
        treasuryService.listenToRentDistributed(async (event) => {
            try {
                await this.handleRentDistributed(event);
            } catch (error) {
                console.error('[Yield Distribution Service] Error handling event:', error);
            }
        });

        console.log('[Yield Distribution Service] Listening for RentDistributed events');
    }

    /**
     * 停止服务
     */
    stop() {
        this.isRunning = false;
        treasuryService.removeAllListeners();
        console.log('[Yield Distribution Service] Stopped');
    }

    /**
     * 处理租金分配事件
     */
    private async handleRentDistributed(event: any) {
        console.log('[Yield Distribution] Received RentDistributed event:', event);

        const {
            equipmentId,
            totalRent,
            toYieldPool,
            transactionHash,
            blockNumber
        } = event;

        try {
            // 1. 获取该设备的所有投资者
            const investments = await prisma.equipmentInvestment.findMany({
                where: {
                    equipment: {
                        tokenId: parseInt(equipmentId)
                    }
                },
                include: {
                    user: {
                        select: {
                            id: true,
                            address: true
                        }
                    },
                    equipment: {
                        select: {
                            id: true,
                            name: true
                        }
                    }
                }
            });

            if (investments.length === 0) {
                console.log(`[Yield Distribution] No investors found for equipment ${equipmentId}`);
                return;
            }

            // 2. 创建 Yield Pool 记录
            const yieldPool = await prisma.yieldPool.create({
                data: {
                    strategyId: investments[0].equipment.id, // 关联设备
                    totalAmount: parseFloat(toYieldPool),
                    status: 'COMPLETED',
                    distributedAt: new Date(),
                    metadata: JSON.stringify({
                        equipmentTokenId: equipmentId,
                        totalRent,
                        transactionHash,
                        blockNumber,
                        distributionMethod: 'TIME_WEIGHTED'
                    })
                }
            });

            // 3. 计算时间加权分配
            const investorWeights = await this.calculateTimeWeightedDistribution(investments);

            // 4. 分配收益到每个投资者
            const yieldAmount = parseFloat(toYieldPool);
            const distributions: any[] = [];

            for (const investor of investorWeights) {
                const distributionAmount = yieldAmount * (investor.weight / 100);

                // 创建分配记录
                const distribution = await prisma.yieldDistribution.create({
                    data: {
                        poolId: yieldPool.id,
                        userId: investor.userId,
                        amount: distributionAmount,
                        percentage: investor.weight,
                        distributedAt: new Date()
                    }
                });

                distributions.push({
                    userId: investor.userId,
                    amount: distributionAmount,
                    weight: investor.weight
                });

                console.log(`[Yield Distribution] Distributed ${distributionAmount} to user ${investor.userId} (weight: ${investor.weight}%)`);
            }

            console.log(`[Yield Distribution] Successfully distributed ${toYieldPool} USDRWA from equipment ${equipmentId}`);
            console.log(`[Yield Distribution] Total investors: ${distributions.length}`);

        } catch (error) {
            console.error('[Yield Distribution] Error processing rent distribution:', error);
            throw error;
        }
    }

    /**
     * 计算时间加权分配
     *
     * 算法：
     * weight = investmentAmount × daysInvested
     * percentage = (investor.weight / totalWeight) × 100
     */
    private async calculateTimeWeightedDistribution(
        investments: any[]
    ): Promise<InvestorWeight[]> {
        const now = new Date();
        let totalWeight = 0;
        const investorWeights: InvestorWeight[] = [];

        // 计算每个投资者的权重
        for (const investment of investments) {
            const investmentDate = new Date(investment.createdAt);
            const daysInvested = Math.ceil(
                (now.getTime() - investmentDate.getTime()) / (1000 * 60 * 60 * 24)
            );

            // 权重 = 投资金额 × 投资天数
            const weight = Number(investment.amount) * Math.max(daysInvested, 1);
            totalWeight += weight;

            investorWeights.push({
                userId: investment.userId,
                investmentAmount: Number(investment.amount),
                daysInvested: Math.max(daysInvested, 1),
                weight: weight
            });
        }

        // 转换为百分比
        return investorWeights.map(investor => ({
            ...investor,
            weight: (investor.weight / totalWeight) * 100
        }));
    }
}

// Export singleton instance
export const yieldDistributionService = new YieldDistributionService();

// If running as standalone script
if (require.main === module) {
    console.log('[Yield Distribution Service] Starting standalone mode...');
    yieldDistributionService.start();

    // Handle graceful shutdown
    process.on('SIGINT', () => {
        console.log('[Yield Distribution Service] Received SIGINT, shutting down...');
        yieldDistributionService.stop();
        process.exit(0);
    });

    process.on('SIGTERM', () => {
        console.log('[Yield Distribution Service] Received SIGTERM, shutting down...');
        yieldDistributionService.stop();
        process.exit(0);
    });
}
