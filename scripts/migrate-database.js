const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
    console.log('Starting database migration...');

    try {
        // 创建示例用户
        const adminUser = await prisma.user.upsert({
            where: { username: 'admin' },
            update: {},
            create: {
                username: 'admin',
                email: 'admin@example.com',
                userType: 'ADMIN',
                walletAddress: '0x1234567890123456789012345678901234567890'
            }
        });

        const investorUser = await prisma.user.upsert({
            where: { username: 'investor1' },
            update: {},
            create: {
                username: 'investor1',
                email: 'investor1@example.com',
                userType: 'INVESTOR',
                walletAddress: '0x2345678901234567890123456789012345678901'
            }
        });

        const renterUser = await prisma.user.upsert({
            where: { username: 'renter1' },
            update: {},
            create: {
                username: 'renter1',
                email: 'renter1@example.com',
                userType: 'RENTER',
                walletAddress: '0x3456789012345678901234567890123456789012'
            }
        });

        console.log('Users created:', { adminUser, investorUser, renterUser });

        // 创建示例设备
        const equipment1 = await prisma.equipment.create({
            data: {
                name: 'CNC精密加工中心',
                category: 'Industrial Equipment',
                model: 'DMG MORI NTX 1000',
                manufacturer: 'DMG MORI',
                purchasePrice: 456000,
                currentValue: 456000,
                status: 'PENDING',
                tokenId: '1',
                contractAddress: '0x7027327EC87E99a65b45D0cBb2351429ED5727e4',
                metadataURI: '/metadata/equipment/equipment_1.json'
            }
        });

        const equipment2 = await prisma.equipment.create({
            data: {
                name: 'MRI核磁共振设备',
                category: 'Medical Equipment',
                model: 'Siemens Magnetom Aera',
                manufacturer: 'Siemens',
                purchasePrice: 480000,
                currentValue: 480000,
                status: 'FUNDED',
                tokenId: '2',
                contractAddress: '0x7027327EC87E99a65b45D0cBb2351429ED5727e4',
                metadataURI: '/metadata/equipment/equipment_2.json'
            }
        });

        const equipment3 = await prisma.equipment.create({
            data: {
                name: '太阳能发电模块',
                category: 'Green Energy',
                model: 'Trina Solar Vertex S+',
                manufacturer: 'Trina Solar',
                purchasePrice: 320000,
                currentValue: 320000,
                status: 'RENTED',
                tokenId: '3',
                contractAddress: '0x7027327EC87E99a65b45D0cBb2351429ED5727e4',
                metadataURI: '/metadata/equipment/equipment_3.json'
            }
        });

        console.log('Equipment created:', { equipment1, equipment2, equipment3 });

        // 创建投资记录
        const investment1 = await prisma.equipmentInvestment.create({
            data: {
                equipmentId: equipment1.id,
                userId: investorUser.id,
                amount: 228000,
                percentage: 50.0
            }
        });

        const investment2 = await prisma.equipmentInvestment.create({
            data: {
                equipmentId: equipment2.id,
                userId: investorUser.id,
                amount: 240000,
                percentage: 50.0
            }
        });

        console.log('Investments created:', { investment1, investment2 });

        // 创建所有权记录
        const ownership1 = await prisma.equipmentOwnership.create({
            data: {
                equipmentId: equipment2.id,
                userId: investorUser.id,
                percentage: 50.0
            }
        });

        const ownership2 = await prisma.equipmentOwnership.create({
            data: {
                equipmentId: equipment2.id,
                userId: adminUser.id,
                percentage: 50.0
            }
        });

        console.log('Ownerships created:', { ownership1, ownership2 });

        // 创建维修记录
        const maintenance1 = await prisma.maintenanceRecord.create({
            data: {
                equipmentId: equipment1.id,
                userId: adminUser.id,
                description: '定期保养和校准',
                cost: 5000,
                serviceProvider: '专业维修服务公司',
                isCompleted: true,
                completedAt: new Date()
            }
        });

        const maintenance2 = await prisma.maintenanceRecord.create({
            data: {
                equipmentId: equipment2.id,
                userId: adminUser.id,
                description: 'MRI设备故障维修',
                cost: 12000,
                serviceProvider: '西门子技术服务',
                isCompleted: false
            }
        });

        console.log('Maintenance records created:', { maintenance1, maintenance2 });

        // 创建租赁合同
        const rentalContract = await prisma.rentalContract.create({
            data: {
                equipmentId: equipment3.id,
                renterId: renterUser.id,
                startDate: new Date('2024-01-01'),
                endDate: new Date('2024-12-31'),
                dailyRate: 500,
                monthlyRate: 15000,
                totalAmount: 180000,
                status: 'ACTIVE',
                contractTerms: JSON.stringify({
                    paymentTerms: 'Monthly',
                    maintenanceResponsibility: 'Lessor',
                    insurance: 'Required'
                })
            }
        });

        console.log('Rental contract created:', rentalContract);

        // 创建租金支付记录
        const payment1 = await prisma.rentalPayment.create({
            data: {
                contractId: rentalContract.id,
                amount: 15000,
                paymentDate: new Date('2024-01-01'),
                dueDate: new Date('2024-01-01'),
                status: 'COMPLETED',
                transactionHash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef'
            }
        });

        const payment2 = await prisma.rentalPayment.create({
            data: {
                contractId: rentalContract.id,
                amount: 15000,
                paymentDate: new Date('2024-02-01'),
                dueDate: new Date('2024-02-01'),
                status: 'PENDING'
            }
        });

        console.log('Rental payments created:', { payment1, payment2 });

        // 创建设备状态历史
        const statusHistory1 = await prisma.equipmentStatusHistory.create({
            data: {
                equipmentId: equipment2.id,
                oldStatus: 'PENDING',
                newStatus: 'FUNDED',
                reason: '设备完全筹资',
                changedBy: adminUser.id
            }
        });

        const statusHistory2 = await prisma.equipmentStatusHistory.create({
            data: {
                equipmentId: equipment3.id,
                oldStatus: 'PURCHASED',
                newStatus: 'RENTED',
                reason: '设备已租出',
                changedBy: adminUser.id
            }
        });

        console.log('Status history created:', { statusHistory1, statusHistory2 });

        console.log('Database migration completed successfully!');

    } catch (error) {
        console.error('Error during migration:', error);
        throw error;
    } finally {
        await prisma.$disconnect();
    }
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    });



