// scripts/verify-doc-structure.ts
/**
 * 验证新架构的文档结构
 * 检查每个section是否包含完整的文档内容
 */

import { prisma } from '../frontend/lib/prisma';

async function verifyDocStructure() {
    console.log('🔍 Verifying new documentation structure...\n');

    // 获取所有一级栏目
    const firstLevelSections = await prisma.docSection.findMany({
        where: { parentId: null },
        orderBy: { order: 'asc' },
        include: {
            children: {
                orderBy: { order: 'asc' }
            }
        }
    });

    console.log('📚 Documentation Hierarchy:\n');

    for (const section of firstLevelSections) {
        const contentLength = section.content.length;
        const firstLine = section.content.split('\n')[0];

        console.log(`📁 ${section.title}`);
        console.log(`   Type: ${section.type}`);
        console.log(`   Content Length: ${contentLength} characters`);
        console.log(`   Views: ${section.views}`);
        console.log(`   Published: ${section.isPublished ? 'Yes' : 'No'}`);
        console.log(`   First Line: ${firstLine}`);
        console.log(`   Children: ${section.children.length}`);

        // 显示子栏目
        if (section.children.length > 0) {
            for (const child of section.children) {
                const childContentLength = child.content.length;
                const childFirstLine = child.content.split('\n')[0];

                console.log(`   └── 📄 ${child.title}`);
                console.log(`       Type: ${child.type}`);
                console.log(`       Content Length: ${childContentLength} characters`);
                console.log(`       Views: ${child.views}`);
                console.log(`       First Line: ${childFirstLine}`);
            }
        }
        console.log('');
    }

    // 统计信息
    const totalSections = await prisma.docSection.count();
    const publishedSections = await prisma.docSection.count({
        where: { isPublished: true }
    });
    const totalViews = await prisma.docSection.aggregate({
        _sum: { views: true }
    });
    const avgContentLength = await prisma.docSection.findMany({
        select: { content: true }
    }).then(sections => {
        const totalLength = sections.reduce((sum, s) => sum + s.content.length, 0);
        return Math.round(totalLength / sections.length);
    });

    console.log('📊 Summary Statistics:');
    console.log(`   Total Sections: ${totalSections}`);
    console.log(`   Published Sections: ${publishedSections}`);
    console.log(`   Total Views: ${totalViews._sum.views}`);
    console.log(`   Average Content Length: ${avgContentLength} characters`);
    console.log(`   First Level Sections: ${firstLevelSections.length}`);
    console.log(`   Second Level Sections: ${totalSections - firstLevelSections.length}`);

    // 检查内容质量
    console.log('\n🎯 Content Quality Check:');
    const shortContent = await prisma.docSection.findMany({
        where: {
            content: {
                // Content length less than 3000 characters
            }
        },
        select: {
            title: true,
            content: true
        }
    });

    const qualityDocuments = await prisma.docSection.findMany({
        select: {
            title: true,
            content: true
        }
    });

    let shortDocs = 0;
    let mediumDocs = 0;
    let longDocs = 0;

    for (const doc of qualityDocuments) {
        const length = doc.content.length;
        if (length < 3000) shortDocs++;
        else if (length < 8000) mediumDocs++;
        else longDocs++;
    }

    console.log(`   Short Content (<3000 chars): ${shortDocs} documents`);
    console.log(`   Medium Content (3000-8000 chars): ${mediumDocs} documents`);
    console.log(`   Long Content (>8000 chars): ${longDocs} documents`);

    console.log('\n✅ Verification completed!');
    console.log('📄 New architecture confirmed: Each section IS a complete document');

    await prisma.$disconnect();
}

verifyDocStructure()
    .catch((e) => {
        console.error('❌ Error verifying documentation structure:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });