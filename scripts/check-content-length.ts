import { prisma } from '../frontend/lib/prisma';

async function checkContentLength() {
    const documents = await prisma.document.findMany({
        select: {
            id: true,
            title: true,
            content: true
        }
    });

    console.log('📊 Document Content Lengths:\n');

    for (const doc of documents) {
        const contentLength = doc.content.length;
        const lines = doc.content.split('\n').length;
        console.log(`📄 ${doc.title}`);
        console.log(`   Characters: ${contentLength}`);
        console.log(`   Lines: ${lines}`);
        console.log(`   First 100 chars: ${doc.content.substring(0, 100)}...`);
        console.log('');
    }

    await prisma.$disconnect();
}

checkContentLength().catch(console.error);
