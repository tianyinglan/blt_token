// scripts/seed-documentation.ts
/**
 * Seed Documentation Data
 *
 * 为文档管理系统生成示例数据
 * 主题：Wealth Link Finance - RWA 设备租赁和基金投资平台
 */

import { prisma } from '../frontend/lib/prisma';

async function main() {
    console.log('🌱 Starting documentation seed...');

    // 清理现有数据
    console.log('🧹 Cleaning existing data...');
    await prisma.document.deleteMany({});
    await prisma.docSection.deleteMany({});

    // ==================== 创建栏目结构 ====================
    console.log('📁 Creating section structure...');

    // 1. Introduction (一级栏目)
    const introSection = await prisma.docSection.create({
        data: {
            title: 'Introduction',
            order: 0
        }
    });

    const introOverview = await prisma.docSection.create({
        data: {
            title: 'Overview',
            parentId: introSection.id,
            order: 0
        }
    });

    const introWhyWLF = await prisma.docSection.create({
        data: {
            title: 'Why Wealth Link Finance',
            parentId: introSection.id,
            order: 1
        }
    });

    const introHowItWorks = await prisma.docSection.create({
        data: {
            title: 'How It Works',
            parentId: introSection.id,
            order: 2
        }
    });

    // 2. Getting Started (一级栏目)
    const gettingStartedSection = await prisma.docSection.create({
        data: {
            title: 'Getting Started',
            order: 1
        }
    });

    const quickStart = await prisma.docSection.create({
        data: {
            title: 'Quick Start Guide',
            parentId: gettingStartedSection.id,
            order: 0
        }
    });

    // 3. Equipment Leasing (一级栏目)
    const equipmentSection = await prisma.docSection.create({
        data: {
            title: 'Equipment Leasing',
            order: 2
        }
    });

    const equipmentOverview = await prisma.docSection.create({
        data: {
            title: 'Leasing Overview',
            parentId: equipmentSection.id,
            order: 0
        }
    });

    // 4. Fund Investment (一级栏目)
    const fundSection = await prisma.docSection.create({
        data: {
            title: 'Fund Investment',
            order: 3
        }
    });

    const fundStrategy = await prisma.docSection.create({
        data: {
            title: 'Investment Strategies',
            parentId: fundSection.id,
            order: 0
        }
    });

    // 5. RWA Technology (一级栏目)
    const rwaSection = await prisma.docSection.create({
        data: {
            title: 'RWA Technology',
            order: 4
        }
    });

    const rwaBasics = await prisma.docSection.create({
        data: {
            title: 'RWA Basics',
            parentId: rwaSection.id,
            order: 0
        }
    });

    // 6. API Documentation (一级栏目)
    const apiSection = await prisma.docSection.create({
        data: {
            title: 'API Documentation',
            order: 5
        }
    });

    const apiAuth = await prisma.docSection.create({
        data: {
            title: 'Authentication',
            parentId: apiSection.id,
            order: 0
        }
    });

    console.log('✅ Section structure created!');

    // ==================== 创建文档内容 ====================
    console.log('📝 Creating documents...');

    // Introduction documents
    await prisma.document.create({
        data: {
            title: 'Welcome to Wealth Link Finance',
            content: `# Welcome to Wealth Link Finance

## Revolutionizing Real-World Asset Investment

Wealth Link Finance (WLF) is a pioneering decentralized platform that bridges traditional asset investment with blockchain technology. We specialize in Real-World Asset (RWA) tokenization, focusing on equipment leasing and fund investment opportunities.

### What Makes Us Different

- **Real Assets, Real Returns**: Invest in tangible equipment and professionally managed funds
- **Blockchain-Powered**: Transparent, secure, and efficient through smart contracts
- **Accessible**: Lower entry barriers for retail investors
- **Diversified**: Multiple asset classes and investment strategies

### Our Mission

To democratize access to institutional-grade investment opportunities by leveraging blockchain technology to tokenize real-world assets, making them accessible, liquid, and transparent for everyone.

### Platform Overview

Our platform consists of two main investment verticals:

1. **Equipment Leasing**: Invest in tokenized industrial equipment and earn rental yields
2. **Fund Investment**: Participate in professionally managed investment funds with various risk profiles

Get started today and join the future of asset investment!`,
            type: 'User Guide',
            firstLevelId: introSection.id,
            secondLevelId: introOverview.id,
            isPublished: true,
            publishedAt: new Date('2024-01-15'),
            views: 3421
        }
    });

    await prisma.document.create({
        data: {
            title: 'Why Choose Wealth Link Finance',
            content: `# Why Choose Wealth Link Finance

## The Future of Investment is Here

### Key Advantages

#### 1. Real-World Asset Backing
Unlike purely digital assets, every token on our platform represents ownership in tangible, revenue-generating assets. This provides:
- Intrinsic value from real-world utility
- Consistent cash flows from equipment rentals
- Protection against pure market speculation

#### 2. Transparency & Security
Built on blockchain technology:
- All transactions recorded on-chain
- Smart contracts automate distributions
- Immutable proof of ownership
- Regular third-party audits

#### 3. Accessibility
- **Low Minimum Investment**: Start with as little as $100
- **24/7 Trading**: Buy and sell tokens anytime
- **Global Access**: Invest from anywhere in the world
- **Simple Interface**: User-friendly platform for all experience levels

#### 4. Professional Management
- Experienced team with backgrounds in traditional finance and blockchain
- Rigorous asset selection and due diligence
- Active asset management and maintenance
- Regular reporting and updates

#### 5. Diversification Opportunities
- Multiple equipment categories (construction, agriculture, industrial)
- Various fund strategies (conservative, balanced, aggressive)
- Geographic diversification across markets
- Risk-adjusted return profiles

### Competitive Returns

Our platform has delivered consistent returns:
- Equipment Leasing: 8-15% APY
- Conservative Funds: 6-10% APY
- Balanced Funds: 10-18% APY
- Growth Funds: 15-25% APY

### Risk Management

We take risk seriously:
- Comprehensive insurance on all equipment
- Reserve funds for maintenance and repairs
- Diversified tenant base
- Regular equipment inspections
- Professional legal structure

Join a thriving community of investors who believe in the future of tokenized real-world assets.`,
            type: 'User Guide',
            firstLevelId: introSection.id,
            secondLevelId: introWhyWLF.id,
            isPublished: true,
            publishedAt: new Date('2024-01-16'),
            views: 2156
        }
    });

    await prisma.document.create({
        data: {
            title: 'How Wealth Link Finance Works',
            content: `# How Wealth Link Finance Works

## The Complete Investment Lifecycle

### Step 1: Asset Acquisition & Tokenization

1. **Asset Sourcing**
   - Our team identifies high-quality equipment and investment opportunities
   - Due diligence: financial analysis, market research, legal review
   - Equipment inspection and valuation

2. **Legal Structure**
   - SPV (Special Purpose Vehicle) created for each asset
   - Clear ownership and liability structure
   - Compliance with regulations

3. **Tokenization**
   - Equipment or fund shares represented as blockchain tokens
   - Each token represents fractional ownership
   - Smart contracts deployed for automation

### Step 2: Investment Phase

1. **Listing**
   - Asset details published on platform
   - Investment terms clearly stated
   - Offering period opens

2. **Investor Participation**
   - Browse available opportunities
   - Review documentation and terms
   - Invest using USDRWA stablecoin
   - Receive ownership tokens instantly

### Step 3: Operations & Revenue

1. **Equipment Leasing**
   - Equipment leased to verified tenants
   - Rental payments collected monthly
   - Maintenance performed as needed
   - Insurance coverage maintained

2. **Fund Management**
   - Professional portfolio management
   - Active trading and rebalancing
   - Risk monitoring and adjustment
   - Performance tracking

### Step 4: Returns Distribution

1. **Automated Distributions**
   - Smart contracts calculate share of returns
   - Time-weighted distribution model
   - Direct to wallet, no intermediaries

2. **Breakdown**
   - 40% to investors (yield pool)
   - 50% to depreciation reserve
   - 10% to maintenance fund

3. **Frequency**
   - Equipment leasing: Monthly
   - Funds: Quarterly or as specified

### Technology Stack

- **Blockchain**: Polygon (MATIC) for low fees
- **Tokens**: ERC-20 standard
- **Smart Contracts**: Audited by CertiK
- **Oracles**: Chainlink for price feeds
- **Storage**: IPFS for documents`,
            type: 'User Guide',
            firstLevelId: introSection.id,
            secondLevelId: introHowItWorks.id,
            isPublished: true,
            publishedAt: new Date('2024-01-17'),
            views: 1892
        }
    });

    // Getting Started documents
    await prisma.document.create({
        data: {
            title: 'Quick Start Guide',
            content: `# Quick Start Guide

## Get Started in 5 Minutes

Welcome to Wealth Link Finance! This guide will help you make your first investment quickly.

### Prerequisites

- A Web3 wallet (MetaMask, WalletConnect, etc.)
- Some MATIC for gas fees (~$1-2 worth)
- USDRWA stablecoins for investing

### Step-by-Step Guide

#### 1. Connect Your Wallet

1. Click "Connect Wallet" in the top right
2. Select your wallet provider
3. Approve the connection request
4. Your address will appear once connected

#### 2. Get USDRWA Tokens

USDRWA is our platform's stablecoin (1 USDRWA = 1 USD)

**Option A: Direct Purchase**
- Click "Buy USDRWA"
- Use credit card or bank transfer
- Tokens arrive in ~10 minutes

**Option B: Swap**
- Go to "Swap" page
- Exchange USDC, USDT, or other tokens
- Instant conversion

#### 3. Browse Opportunities

**Equipment Leasing**
1. Navigate to "Equipment" tab
2. Browse available equipment
3. Click for details: specs, location, tenant, returns
4. Check expected APY and terms

**Fund Investment**
1. Go to "Funds" tab
2. Review fund strategies
3. Compare risk/return profiles
4. Read fund documents

#### 4. Make Your First Investment

1. Click "Invest" on chosen opportunity
2. Enter investment amount
3. Review terms and fees
4. Approve USDRWA spending (first time only)
5. Confirm investment
6. Wait for transaction confirmation

Congratulations! You're now an investor.

### Tips for Success

- Start Small: Begin with a modest amount to learn the platform
- Diversify: Spread investments across multiple assets
- Read Everything: Understand risks before investing
- Check Regularly: Monitor your portfolio weekly
- Join Community: Ask questions in our Discord/Telegram

### Common Questions

**Q: What's the minimum investment?**
A: $100 for most opportunities

**Q: When do I get returns?**
A: Equipment: monthly. Funds: quarterly

**Q: Can I withdraw anytime?**
A: Check each investment's lock-up period. Secondary market may be available.

**Q: Are there fees?**
A: Platform fee: 1% on investment. Performance fee: 10% on profits.

**Q: Is it safe?**
A: All assets insured. Smart contracts audited. But all investments carry risk.`,
            type: 'User Guide',
            firstLevelId: gettingStartedSection.id,
            secondLevelId: quickStart.id,
            isPublished: true,
            publishedAt: new Date('2024-01-18'),
            views: 4521
        }
    });

    // Equipment Leasing document
    await prisma.document.create({
        data: {
            title: 'Equipment Leasing Overview',
            content: `# Equipment Leasing Overview

## Invest in Real, Revenue-Generating Assets

### What is Equipment Leasing?

Equipment leasing on Wealth Link Finance allows you to invest in tokenized industrial and commercial equipment that generates rental income. Each piece of equipment is:

- **Professionally selected**: Thorough due diligence and market analysis
- **Fully insured**: Comprehensive coverage against damage and loss
- **Actively managed**: Regular maintenance and tenant relations
- **Tokenized**: Fractional ownership via blockchain tokens

### Equipment Categories

#### Construction Equipment
- Excavators, bulldozers, cranes
- High demand from construction companies
- Typical APY: 10-14%
- Average lease term: 2-3 years

#### Agricultural Machinery
- Tractors, harvesters, irrigation systems
- Seasonal demand patterns
- Typical APY: 8-12%
- Average lease term: 1-2 years

#### Industrial Equipment
- Manufacturing machinery, forklifts
- Stable, long-term tenants
- Typical APY: 9-13%
- Average lease term: 3-5 years

### How Returns Work

#### Revenue Sources
1. **Monthly Rental Payments**: Primary income from lessees
2. **Residual Value**: Equipment appreciation or resale
3. **Tax Benefits**: Depreciation advantages (consult tax advisor)

#### Distribution Model
- **40% to Investors**: Distributed based on ownership percentage
- **50% to Depreciation Fund**: For equipment replacement
- **10% to Maintenance**: Repairs and upkeep

#### Time-Weighted Returns
Your share of distributions is calculated by:
- Investment amount × Time invested
- Longer holders get proportionally more
- Encourages stable, long-term investment

### Risk Factors

Understand the Risks:
- Tenant default (mitigated by insurance)
- Equipment damage (comprehensive insurance)
- Market value decline (depreciation fund)
- Liquidity (may be lock-up period)

### Protection Mechanisms

- Insurance: All equipment fully insured
- Reserves: Maintenance and depreciation funds
- Screening: Rigorous tenant vetting
- Diversification: Multiple tenants and equipment types
- Legal: Proper title and security interests`,
            type: 'User Guide',
            firstLevelId: equipmentSection.id,
            secondLevelId: equipmentOverview.id,
            isPublished: true,
            publishedAt: new Date('2024-01-20'),
            views: 2847
        }
    });

    // RWA Technology document
    await prisma.document.create({
        data: {
            title: 'Understanding Real-World Assets (RWA)',
            content: `# Understanding Real-World Assets (RWA)

## The Bridge Between Traditional Finance and DeFi

### What Are Real-World Assets?

Real-World Assets (RWAs) are tangible, physical assets that exist outside the blockchain but are represented digitally through tokenization. Examples include:

- **Equipment & Machinery**: Construction, agriculture, industrial
- **Real Estate**: Properties, land, buildings
- **Debt Instruments**: Loans, bonds, mortgages
- **Collectibles**: Art, wine, luxury goods
- **Commodities**: Gold, oil, agricultural products

### Why RWA Matters

#### The Problem with Traditional Assets
- **High Barriers**: Large minimum investments ($50K+)
- **Illiquidity**: Hard to buy/sell quickly
- **Limited Access**: Geographic and regulatory restrictions
- **Opacity**: Lack of transparency in ownership and transactions
- **Intermediaries**: Banks and brokers add cost and friction

#### The RWA Solution
- **Fractional Ownership**: Invest from $100
- **24/7 Liquidity**: Trade anytime, anywhere
- **Global Access**: No geographic limitations
- **Transparency**: All transactions on-chain
- **Efficiency**: Smart contracts reduce costs

### How Tokenization Works

#### Step 1: Asset Identification
- Select high-quality, income-generating asset
- Legal and financial due diligence
- Professional valuation

#### Step 2: Legal Structure
- Create SPV (Special Purpose Vehicle)
- Transfer asset ownership to SPV
- Define investor rights and protections

#### Step 3: Token Creation
- Deploy smart contract
- Mint tokens representing ownership
- Each token represents fractional share of asset

#### Step 4: Distribution
- Tokens offered to investors
- Funds collected in smart contract
- Automatic ownership transfer

#### Step 5: Operations
- Asset generates revenue
- Smart contract distributes returns
- Transparent, automated process

### Technical Architecture

#### Blockchain Layer
- **Network**: Polygon (Layer 2 Ethereum)
- **Reason**: Low fees, fast transactions, high security
- **Standards**: ERC-20 tokens

#### Smart Contracts
Smart contracts automate ownership, revenue distribution, and compliance.

#### Oracles & Data
- **Chainlink**: Price feeds and external data
- **IPFS**: Document storage (lease agreements, photos)

### Benefits of RWA on Blockchain

#### For Investors
1. **Accessibility**: Lower minimums
2. **Liquidity**: Secondary markets
3. **Transparency**: View everything on-chain
4. **Efficiency**: Lower fees than traditional
5. **Diversification**: Access to new asset classes

#### For Asset Owners
1. **Capital Access**: Unlock asset value
2. **Global Reach**: Worldwide investor base
3. **Reduced Costs**: Fewer intermediaries
4. **Automation**: Smart contract efficiency
5. **Compliance**: Built-in regulatory features

### Market Size & Growth

The RWA tokenization market is exploding:
- **2023 Market Size**: $2.3 billion
- **2030 Projection**: $16 trillion (Boston Consulting Group)
- **Growth Rate**: 60%+ annually
- **Adoption**: Major banks and institutions entering

The future of finance is here. Real assets, real returns, real blockchain.`,
            type: 'Whitepaper',
            firstLevelId: rwaSection.id,
            secondLevelId: rwaBasics.id,
            isPublished: true,
            publishedAt: new Date('2024-01-22'),
            views: 5678
        }
    });

    // API Documentation
    await prisma.document.create({
        data: {
            title: 'Authentication Guide',
            content: `# API Authentication Guide

## Secure Access to Wealth Link Finance API

### Overview

The Wealth Link Finance API uses JWT (JSON Web Tokens) for authentication. All API requests must include a valid token.

### Getting Your API Key

#### For Administrators
1. Log in to admin panel
2. Navigate to "Settings" > "API Keys"
3. Click "Generate New Key"
4. Save your API key securely (shown only once!)

#### For Users
1. Connect your wallet
2. Sign authentication message
3. Receive JWT token
4. Token expires in 24 hours

### Authentication Methods

#### Method 1: Wallet Signature (Web3)

POST /api/auth
Content-Type: application/json

Body:
{
  "address": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
  "signature": "0x...",
  "message": "Sign in to Wealth Link Finance"
}

Response:
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": "24h"
}

### Using Your Token

Include the token in the Authorization header:

GET /api/equipment/list
Authorization: Bearer your_jwt_token_here

### Security Best Practices

#### DO:
- Store tokens securely (httpOnly cookies for web)
- Implement token refresh logic
- Use HTTPS only
- Set short expiration times
- Invalidate tokens on logout

#### DON'T:
- Share your API key
- Commit tokens to version control
- Use HTTP (unencrypted)
- Store in localStorage for sensitive operations
- Ignore token expiration

### Rate Limiting

To ensure fair usage:
- **General Endpoints**: 100 requests/minute
- **Auth Endpoints**: 10 requests/minute
- **Write Operations**: 50 requests/minute

### Error Codes

| Code | Meaning | Solution |
|------|---------|----------|
| 401 | Unauthorized | Check token validity |
| 403 | Forbidden | Insufficient permissions |
| 429 | Too Many Requests | Slow down, retry after reset |
| 500 | Server Error | Contact support |

For support: api-support@wealthlink.finance`,
            type: 'API Docs',
            firstLevelId: apiSection.id,
            secondLevelId: apiAuth.id,
            isPublished: true,
            publishedAt: new Date('2024-01-25'),
            views: 1523
        }
    });

    // Fund Investment document
    await prisma.document.create({
        data: {
            title: 'Fund Investment Strategies',
            content: `# Fund Investment Strategies

## Professionally Managed Portfolios for Every Risk Profile

### Available Fund Strategies

#### Conservative Fund (Low Risk)
**Target APY**: 6-10%
**Risk Level**: Low
**Ideal For**: Risk-averse investors, retirement savings

**Strategy:**
- 70% stable equipment leases (A-rated tenants)
- 20% government bonds and treasuries
- 10% blue-chip dividend stocks

**Characteristics:**
- Low volatility
- Stable monthly returns
- Capital preservation focus
- Minimal drawdown risk

---

#### Balanced Fund (Medium Risk)
**Target APY**: 10-18%
**Risk Level**: Medium
**Ideal For**: Most investors seeking growth with moderate risk

**Strategy:**
- 40% equipment leasing (mixed tenants)
- 30% corporate bonds
- 20% dividend growth stocks
- 10% real estate investments

**Characteristics:**
- Balanced risk/return
- Quarterly rebalancing
- Diversified across asset classes
- Moderate volatility

---

#### Growth Fund (High Risk)
**Target APY**: 15-25%
**Risk Level**: High
**Ideal For**: Aggressive investors, long-term wealth building

**Strategy:**
- 30% high-yield equipment leases
- 30% growth stocks
- 20% emerging market exposure
- 20% alternative investments

**Characteristics:**
- Maximum growth potential
- Higher volatility
- Active management
- Longer recommended holding period (3-5 years)

---

### Fund Management Process

#### 1. Research & Selection
- Macro economic analysis
- Sector research
- Individual asset due diligence
- Risk assessment

#### 2. Portfolio Construction
- Asset allocation based on strategy
- Diversification across sectors and geographies
- Position sizing based on conviction
- Risk budgeting

#### 3. Active Management
- Continuous monitoring
- Tactical adjustments
- Rebalancing based on market conditions
- Risk management

#### 4. Performance Reporting
- Monthly performance updates
- Quarterly detailed reports
- Annual tax documents
- Transparent fee disclosure

### Fees & Costs

#### Management Fees
- Conservative Fund: 0.5% annually
- Balanced Fund: 0.75% annually
- Growth Fund: 1.0% annually

#### Performance Fees
- 10% of profits above hurdle rate
- High water mark protection
- Only charged on realized gains

### Investment Minimums & Terms

| Fund | Minimum | Lock-up | Redemption |
|------|---------|---------|------------|
| Conservative | $1,000 | None | Monthly |
| Balanced | $2,500 | 3 months | Quarterly |
| Growth | $5,000 | 6 months | Quarterly |

### Historical Performance

#### Conservative Fund
- 2021: +7.2%
- 2022: +8.1%
- 2023: +8.9%
- **3-Year Average: +8.1%**

#### Balanced Fund
- 2021: +12.5%
- 2022: +9.8%
- 2023: +14.7%
- **3-Year Average: +12.3%**

#### Growth Fund
- 2021: +21.3%
- 2022: +11.2%
- 2023: +23.8%
- **3-Year Average: +18.8%**

*Past performance does not guarantee future results*

Start building wealth with professional management today!`,
            type: 'User Guide',
            firstLevelId: fundSection.id,
            secondLevelId: fundStrategy.id,
            isPublished: true,
            publishedAt: new Date('2024-01-28'),
            views: 1876
        }
    });

    console.log('✅ Documents created!');

    // 统计信息
    const sectionCount = await prisma.docSection.count();
    const documentCount = await prisma.document.count();
    const firstLevelCount = await prisma.docSection.count({
        where: { parentId: null }
    });
    const secondLevelCount = await prisma.docSection.count({
        where: { parentId: { not: null } }
    });

    console.log('\n📊 Seed Summary:');
    console.log(`   Total Sections: ${sectionCount}`);
    console.log(`   - First Level: ${firstLevelCount}`);
    console.log(`   - Second Level: ${secondLevelCount}`);
    console.log(`   Total Documents: ${documentCount}`);
    console.log(`   Total Views: ${3421 + 2156 + 1892 + 4521 + 2847 + 5678 + 1523 + 1876}`);

    console.log('\n✨ Documentation seed completed successfully!');
}

main()
    .catch((e) => {
        console.error('❌ Error seeding documentation:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
