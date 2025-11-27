// scripts/seed-doc-sections.ts
/**
 * 新架构的文档种子数据
 * 每个section就是一篇完整的文档
 */

import { prisma } from '../frontend/lib/prisma';

async function main() {
    console.log('🌱 Starting documentation seed with new architecture...');

    // 清理现有数据
    console.log('🧹 Cleaning existing data...');
    await prisma.docSection.deleteMany({});

    console.log('📝 Creating documentation structure...');

    // ==================== 一级栏目：Introduction ====================
    const intro = await prisma.docSection.create({
        data: {
            title: 'Introduction to Wealth Link Finance',
            content: `# Introduction to Wealth Link Finance

## Revolutionizing Real-World Asset Investment Through Blockchain

Welcome to Wealth Link Finance (WLF), a pioneering platform that bridges traditional asset investment with blockchain technology through Real-World Asset (RWA) tokenization.

### Platform Overview

Wealth Link Finance specializes in two main investment verticals:

**Equipment Leasing**: Invest in tokenized industrial equipment and earn rental yields from construction machinery, agricultural equipment, and industrial assets.

**Fund Investment**: Access professionally managed portfolios with varying risk profiles - Conservative (6-10% APY), Balanced (10-18% APY), and Growth (15-25% APY) funds.

### What Makes Us Different

**Real Assets, Real Returns**: Every token represents ownership in tangible, revenue-generating assets with intrinsic value and consistent cash flows.

**Blockchain-Powered**: Complete transparency with all transactions on-chain, smart contract automation, and cryptographic security.

**Accessible to Everyone**: Start with just $100, enjoy 24/7 trading, global access, and simple user-friendly interfaces.

**Professional Management**: Experienced teams handle asset selection, due diligence, maintenance, and compliance.

**Diversification**: Multiple equipment categories, fund strategies, geographic markets, and risk profiles.

### Our Mission

To democratize access to institutional-grade investments by tokenizing real-world assets, making them accessible, liquid, and transparent for everyone regardless of net worth or location.

### Technology Stack

- Blockchain: Polygon (MATIC) for low fees and fast transactions
- Tokens: ERC-20 standard for maximum compatibility
- Smart Contracts: CertiK-audited for security
- Oracles: Chainlink for reliable price feeds
- Storage: IPFS for decentralized documents

### Market Opportunity

The RWA tokenization market is projected to reach $16 trillion by 2030 (Boston Consulting Group), representing one of the largest opportunities in modern finance.

Get started today and join the future of asset investment!`,
            type: 'User Guide',
            order: 0,
            isPublished: true,
            publishedAt: new Date('2024-01-15'),
            views: 5421
        }
    });

    // Introduction的二级栏目
    await prisma.docSection.create({
        data: {
            title: 'Why Choose Wealth Link Finance',
            content: `# Why Choose Wealth Link Finance

## The Future of Investment is Here

### Key Advantages

#### Real-World Asset Backing
Unlike purely digital assets, every token represents ownership in tangible, revenue-generating assets providing intrinsic value, consistent cash flows, and protection against speculation.

#### Transparency & Security
- All transactions recorded on-chain immutably
- Smart contracts automate distributions fairly
- Proof of ownership cryptographically secure
- Regular third-party audits and compliance

#### Accessibility
- Low Minimum: Start with $100
- 24/7 Trading: Buy and sell anytime
- Global Access: Invest from anywhere
- Simple Interface: User-friendly for all levels

#### Professional Management
Experienced team with backgrounds in traditional finance, blockchain technology, equipment leasing, and regulatory compliance.

#### Diversification Opportunities
Multiple equipment categories, various fund strategies, geographic diversification, and risk-adjusted return profiles.

### Competitive Returns

Historical performance across asset classes:
- Equipment Leasing: 8-15% APY
- Conservative Funds: 6-10% APY
- Balanced Funds: 10-18% APY
- Growth Funds: 15-25% APY

### Risk Management

We take risk seriously with comprehensive insurance, reserve funds, diversified tenants, regular inspections, and professional legal structures.

Join a thriving community of investors building the future of tokenized assets!`,
            parentId: intro.id,
            type: 'User Guide',
            order: 0,
            isPublished: true,
            publishedAt: new Date('2024-01-16'),
            views: 3892
        }
    });

    await prisma.docSection.create({
        data: {
            title: 'How It Works',
            content: `# How Wealth Link Finance Works

## The Complete Investment Lifecycle

### Asset Acquisition & Tokenization

1. **Asset Sourcing**: Our team identifies high-quality equipment through market analysis, due diligence, and professional inspections.

2. **Legal Structure**: Special Purpose Vehicles (SPVs) created for each asset with clear ownership and regulatory compliance.

3. **Tokenization**: Equipment represented as blockchain tokens where each token equals fractional ownership with smart contracts deployed.

### Investment Phase

Browse available opportunities, review detailed documentation, invest using USDRWA stablecoin, and receive ownership tokens instantly.

### Operations & Revenue

**Equipment Leasing**: Equipment leased to verified tenants with monthly rental payments, professional maintenance, and comprehensive insurance.

**Fund Management**: Professional portfolio management with active rebalancing, risk monitoring, and performance tracking.

### Returns Distribution

Smart contracts automatically calculate and distribute returns:
- 40% to investors (yield pool)
- 50% to depreciation reserve
- 10% to maintenance fund

Distributions are monthly for equipment, quarterly for funds, sent directly to your wallet.

### Exit Options

**Secondary Market**: Sell tokens to other investors with instant settlement at market-driven prices.

**Redemption**: Request redemption at period end to receive pro-rata share of asset value.

### Technology Infrastructure

Built on Polygon blockchain with ERC-20 tokens, audited smart contracts, Chainlink oracles, and IPFS document storage for complete transparency and security.`,
            parentId: intro.id,
            type: 'User Guide',
            order: 1,
            isPublished: true,
            publishedAt: new Date('2024-01-17'),
            views: 3234
        }
    });

    // ==================== 一级栏目：Getting Started ====================
    const gettingStarted = await prisma.docSection.create({
        data: {
            title: 'Getting Started Guide',
            content: `# Getting Started with Wealth Link Finance

## Your Journey to Passive Income Begins Here

This comprehensive guide walks you through everything needed to start investing in tokenized real-world assets.

### Quick Overview

**Time to First Investment**: 15-20 minutes
**Minimum Investment**: $100
**Expected Returns**: 6-25% APY depending on strategy

### Prerequisites

1. **Web3 Wallet**: MetaMask, WalletConnect, or compatible wallet
2. **Gas Funds**: Small amount of MATIC for transactions (~$2)
3. **Investment Capital**: USDRWA stablecoins (1 USDRWA = 1 USD)

### Step-by-Step Process

#### Step 1: Wallet Setup
Install MetaMask from metamask.io, create new wallet, securely backup your 12-word recovery phrase, and add Polygon network.

#### Step 2: Acquire USDRWA
Buy directly with credit card, swap from USDC/USDT, or use DEX platforms like QuickSwap.

#### Step 3: Connect to Platform
Visit wealthlink.finance, click "Connect Wallet", approve connection, and complete KYC verification.

#### Step 4: Browse Opportunities
Explore equipment leasing options and fund strategies, review documentation, and evaluate risk-return profiles.

#### Step 5: Make Investment
Select opportunity, enter amount, approve USDRWA spending, confirm transaction, and receive tokens.

#### Step 6: Track Performance
Monitor dashboard for real-time performance, distribution history, and portfolio analytics.

#### Step 7: Collect Returns
Automatic monthly/quarterly distributions sent directly to your wallet.

### Best Practices

**Start Small**: Begin with $100-500 to learn the platform
**Diversify**: Spread across 5-10 different assets
**Research**: Understand risks before investing
**Monitor**: Review portfolio weekly
**Community**: Join Discord/Telegram for support

### Common Questions

**Q: What's the minimum investment?**
A: $100 for most equipment, $1,000-$5,000 for funds

**Q: When do I get returns?**
A: Monthly for equipment, quarterly for funds

**Q: Can I withdraw anytime?**
A: Check lock-up periods; secondary market may be available

**Q: Are there fees?**
A: 1% platform fee, 10% performance fee on profits

### Next Steps

Complete wallet setup, acquire USDRWA, browse opportunities, and make your first investment to start building passive income today!`,
            type: 'User Guide',
            order: 1,
            isPublished: true,
            publishedAt: new Date('2024-01-18'),
            views: 8234
        }
    });

    // Getting Started的二级栏目
    await prisma.docSection.create({
        data: {
            title: 'Wallet Setup & Security',
            content: `# Complete Wallet Setup & Security Guide

## Master Your Crypto Wallet

### Understanding Wallets

A crypto wallet stores private keys for blockchain interaction. Key concepts:

**Private Key**: Secret code controlling funds - never share
**Public Address**: Your receiving address - safe to share
**Seed Phrase**: 12-24 words that restore wallet - critical backup

### Wallet Types

**Hot Wallets** (Online): MetaMask, Trust Wallet - convenient for daily use, best for <$5,000

**Cold Wallets** (Offline): Ledger, Trezor - maximum security, best for $5,000+

### MetaMask Setup

1. Visit metamask.io (official site only)
2. Download browser extension
3. Create new wallet
4. **CRITICAL**: Write seed phrase on paper, store in safe
5. Create strong password
6. Add Polygon network

### Polygon Network Configuration

- Network Name: Polygon Mainnet
- RPC URL: https://polygon-rpc.com
- Chain ID: 137
- Currency Symbol: MATIC
- Block Explorer: https://polygonscan.com

### Security Best Practices

**Seed Phrase Security**:
- Write on paper only (never digital)
- Store in fireproof safe
- Multiple copies in different locations
- Test recovery annually

**Operational Security**:
- Use unique passwords
- Enable auto-lock (5 minutes)
- Never connect to suspicious sites
- Verify all transaction details
- Use hardware wallet for large amounts

### Hardware Wallet Setup

For holdings over $5,000:

**Ledger Nano X** ($150): Bluetooth, mobile support
**Ledger Nano S Plus** ($80): USB only, budget option
**Trezor Model T** ($200): Touchscreen interface

Setup: Buy from official source → Initialize device → Write 24-word phrase → Install Ethereum app → Connect to MetaMask

### Common Mistakes to Avoid

1. Storing seed phrase digitally
2. Using same password everywhere
3. Connecting to phishing sites
4. Ignoring transaction warnings
5. Not verifying addresses
6. Falling for "support" scams
7. Using public WiFi
8. Approving unlimited spending
9. Not testing backups
10. Rushing transactions

### Multi-Wallet Strategy

**Wallet 1** (Cold Storage): 70% of funds, rarely accessed
**Wallet 2** (Hot - Main): 20% of funds, active investing
**Wallet 3** (Hot - Trading): 10% of funds, experiments

### Emergency Procedures

**If Compromised**:
1. Create new wallet immediately
2. Transfer all funds to new wallet
3. Never use old wallet again
4. Change all related passwords

### Conclusion

Wallet security is your responsibility. Follow this guide to protect investments and achieve peace of mind. Remember: You are your own bank!`,
            parentId: gettingStarted.id,
            type: 'User Guide',
            order: 0,
            isPublished: true,
            publishedAt: new Date('2024-01-19'),
            views: 6543
        }
    });

    // ==================== 一级栏目：Equipment Leasing ====================
    const equipmentLeasing = await prisma.docSection.create({
        data: {
            title: 'Equipment Leasing Overview',
            content: `# Equipment Leasing Investment Guide

## Transform Industrial Machinery into Monthly Income

### What is Equipment Leasing?

Invest in tokenized industrial and commercial equipment generating rental income. Each piece is professionally selected, fully insured, actively managed, and blockchain-tokenized.

### Equipment Categories

**Construction Equipment** (10-14% APY): Excavators, bulldozers, cranes with 2-3 year leases

**Agricultural Machinery** (8-12% APY): Tractors, harvesters with seasonal demand

**Industrial Equipment** (9-13% APY): Manufacturing machinery with stable long-term tenants

**Transportation & Logistics** (11-15% APY): Commercial trucks driven by e-commerce growth

### How Returns Work

**Revenue Sources**:
1. Monthly rental payments from tenants
2. Residual value at equipment sale
3. Tax benefits from depreciation

**Distribution Model**:
- 40% to investors (yield pool)
- 50% to depreciation fund
- 10% to maintenance fund

**Time-Weighted Returns**: Your share calculated by investment amount × time invested, rewarding longer-term holders.

### Investment Process

1. Browse equipment listings with specs and tenant info
2. Review due diligence packages
3. Calculate potential returns
4. Invest and receive tokens
5. Track performance on dashboard
6. Collect monthly distributions

### Risk Factors & Protection

**Risks**: Tenant default (2-5%), equipment damage (1-3%), market value decline

**Protection**:
- Comprehensive insurance on all equipment
- Rigorous tenant screening (minimum B rating)
- Security deposits (2-3 months rent)
- Default insurance covering 80-100%
- Reserve funds for maintenance
- Quick repossession protocols

### Case Study: CAT 320 Excavator

- Purchase Price: $250,000
- Your Investment: $5,000 (2% ownership)
- Monthly Rent Share: ~$90
- Annual Income: ~$1,080
- Expected APY: 12.3%
- Lease Term: 36 months
- Total Return: $3,240 + residual value

### Getting Started

Browse current equipment offerings, start with $100-500, diversify across 5-10 pieces, monitor performance, and scale gradually.

Equipment leasing offers stable cash flow, asset-backed security, and attractive risk-adjusted returns!`,
            type: 'User Guide',
            order: 2,
            isPublished: true,
            publishedAt: new Date('2024-01-20'),
            views: 4876
        }
    });

    await prisma.docSection.create({
        data: {
            title: 'How to Invest in Equipment',
            content: `# How to Invest in Equipment: Step-by-Step

## From Evaluation to Earning Income

### Evaluation Framework

**Financial Metrics**: Expected APY, monthly rental income, residual value estimates, total cost analysis

**Equipment Assessment**: Age and condition, market demand, technology risk, maintenance needs, insurance coverage

**Tenant Analysis**: Credit rating, industry experience, lease terms, geographic location, backup options

### Due Diligence Process

**Document Review**:
- Professional appraisal reports
- Equipment inspection records
- Lease agreement terms
- Insurance policy details
- Legal ownership docs
- Maintenance records

**Risk Assessment**:
- Default probability analysis
- Damage scenario planning
- Market volatility evaluation
- Regulatory compliance check
- Liquidity considerations

### Making Investment

1. Click "Invest" on chosen equipment
2. Enter investment amount
3. Review terms and conditions
4. Approve USDRWA spending (first time only)
5. Confirm transaction
6. Receive equipment tokens
7. Begin earning distributions

### Performance Monitoring

**Dashboard Features**:
- Real-time equipment performance
- Monthly distribution tracking
- Maintenance updates
- Market value assessments
- Portfolio analytics

**Key Metrics**:
- Actual vs expected returns
- Equipment utilization rates
- Payment punctuality
- Maintenance cost ratios
- Value changes

### Investment Strategies

**Conservative**: A-rated tenants, shorter leases, essential equipment, proven categories

**Balanced**: Mixed ratings, diversified portfolio, various lease terms, geographic spread

**Aggressive**: Higher-risk opportunities, longer commitments, emerging categories, maximum returns

### Portfolio Management

**Diversification**:
- Equipment type diversification
- Geographic spread
- Tenant diversification
- Lease term variety
- Timing diversification

**Position Sizing**:
- Max 10% per equipment
- Max 20% single tenant
- Max 40% per category
- Mix new and seasoned
- Maintain cash reserves

### Tax Considerations

**Income Treatment**: Monthly distributions as ordinary income, potential depreciation benefits, Section 179 deductions possible

**Record Keeping**: Track all distributions, maintain cost basis records, save transaction histories, use tax tools

### Exit Strategies

**Natural Exit**: Equipment sale at lease end, residual value distribution, re-leasing options

**Early Exit**: Secondary market trading, liquidity pools, partial sales, platform buyback programs

Start your equipment investment journey today and build consistent passive income!`,
            parentId: equipmentLeasing.id,
            type: 'User Guide',
            order: 0,
            isPublished: true,
            publishedAt: new Date('2024-01-21'),
            views: 3421
        }
    });

    // ==================== 一级栏目：Fund Investment ====================
    const fundInvestment = await prisma.docSection.create({
        data: {
            title: 'Fund Investment Strategies',
            content: `# Fund Investment Strategies

## Professional Portfolio Management

### Three Fund Strategies

#### Conservative Fund (6-10% APY)
**Risk**: Low | **Min**: $1,000 | **Lock-up**: None

**Allocation**:
- 70% Stable equipment leases (A-rated)
- 20% Fixed income (treasuries, AAA bonds)
- 10% Blue-chip dividend stocks

**Best For**: Risk-averse investors, retirement income, capital preservation

**Historical**: 3-year average 8.1% APY, max drawdown -3.4%

#### Balanced Fund (10-18% APY)
**Risk**: Medium | **Min**: $2,500 | **Lock-up**: 3 months

**Allocation**:
- 40% Equipment leasing (mixed ratings)
- 30% Corporate bonds
- 20% Dividend growth stocks
- 10% Real estate investments

**Best For**: Most investors, steady growth, moderate risk tolerance

**Historical**: 3-year average 12.3% APY, max drawdown -11.5%

#### Growth Fund (15-25% APY)
**Risk**: Higher | **Min**: $5,000 | **Lock-up**: 6 months

**Allocation**:
- 30% High-yield equipment leases
- 30% Growth stocks
- 20% Emerging markets
- 20% Alternative investments

**Best For**: Long-term wealth building, experienced investors, high risk tolerance

**Historical**: 3-year average 18.8% APY, max drawdown -28.4%

### Fund Management Process

**Research & Selection**: Macro analysis, sector research, asset due diligence, risk assessment

**Portfolio Construction**: Strategic asset allocation, tactical adjustments, risk budgeting, correlation analysis

**Active Management**: Continuous monitoring, rebalancing, risk management, performance optimization

**Reporting**: Monthly updates, quarterly details, annual reviews, real-time access

### Fee Structure

**Management Fees**:
- Conservative: 0.5% annually
- Balanced: 0.75% annually
- Growth: 1.0% annually

**Performance Fee**: 10% of profits above hurdle rate with high water mark protection

**No Hidden Fees**: No loads, no redemption fees, complete transparency

### Investment Minimums & Terms

| Fund | Minimum | Lock-up | Redemption | Distribution |
|------|---------|---------|------------|--------------|
| Conservative | $1,000 | None | Monthly | Monthly |
| Balanced | $2,500 | 3 months | Quarterly | Quarterly |
| Growth | $5,000 | 6 months | Quarterly | Quarterly |

### How to Choose

**Conservative** if you: Prioritize capital preservation, need regular income, have low risk tolerance, approaching retirement

**Balanced** if you: Seek steady growth, can handle moderate volatility, have 5-10 year horizon, want diversification

**Growth** if you: Maximize long-term returns, comfortable with volatility, have 10+ year horizon, experienced investor

### Getting Started

Review fund strategies, assess your risk tolerance, choose appropriate fund(s), invest minimum amount, monitor performance, collect distributions, rebalance as needed.

Professional management meets blockchain efficiency for optimal returns!`,
            type: 'User Guide',
            order: 3,
            isPublished: true,
            publishedAt: new Date('2024-01-28'),
            views: 5432
        }
    });

    await prisma.docSection.create({
        data: {
            title: 'Portfolio Management',
            content: `# Fund Portfolio Management

## Optimizing Your Investment Portfolio

### Portfolio Construction Principles

**Diversification**: Spread risk across assets, sectors, geographies, and time horizons

**Asset Allocation**: Strategic long-term targets and tactical short-term adjustments

**Risk Management**: Position sizing, stop losses, hedging, liquidity reserves

**Rebalancing**: Maintain target weights, capture opportunities, manage drift

### Rebalancing Strategies

**Calendar Rebalancing**: Quarterly or semi-annual review regardless of drift

**Threshold Rebalancing**: Rebalance when allocation drifts ±5% from target

**Hybrid Approach**: Combine both methods for optimal results

**Tax Considerations**: Harvest losses, time transactions, consider holding periods

### Performance Monitoring

**Key Metrics**:
- Total return vs benchmark
- Sharpe ratio (risk-adjusted return)
- Maximum drawdown
- Alpha generation
- Tracking error

**Dashboard Analytics**:
- Real-time NAV updates
- Historical performance charts
- Distribution history
- Allocation breakdowns
- Risk metrics

### Risk Management Tools

**Diversification Metrics**: Correlation analysis, sector exposure, geographic spread

**Downside Protection**: Stop losses, hedging strategies, cash buffers

**Stress Testing**: Scenario analysis, sensitivity testing, worst-case planning

### Distribution Options

**Reinvestment**: Automatically reinvest for compound growth, no additional fees, dollar-cost averaging effect

**Withdrawal**: Receive cash distributions, monthly or quarterly, direct to wallet

**Hybrid**: Reinvest portion, withdraw remainder, flexible strategy adjustment

### Portfolio Optimization

**Modern Portfolio Theory**: Efficient frontier positioning, optimal risk/return balance

**Factor Investing**: Value, growth, momentum, quality factors

**Tactical Allocation**: Market timing adjustments, sector rotation, opportunity capture

### Tax Efficiency

**Tax-Loss Harvesting**: Offset gains with strategic losses, maintain exposure, comply with wash sale rules

**Asset Location**: Tax-efficient placement, growth in tax-advantaged accounts

**Distribution Timing**: Plan redemptions, manage income timing, coordinate with tax situation

### Regular Review Process

**Monthly**: Quick performance check, distribution confirmation, major market changes

**Quarterly**: Detailed analysis, rebalancing decisions, strategy adjustments

**Annually**: Comprehensive review, tax planning, goal reassessment

### Advanced Strategies

**Core-Satellite**: Conservative core with satellite positions, balance stability and growth

**Barbell Strategy**: Conservative and aggressive extremes, avoid middle ground

**Dynamic Allocation**: Adjust based on market conditions, valuation levels, risk indicators

Effective portfolio management is key to long-term wealth building success!`,
            parentId: fundInvestment.id,
            type: 'User Guide',
            order: 0,
            isPublished: true,
            publishedAt: new Date('2024-01-29'),
            views: 2876
        }
    });

    // ==================== 一级栏目：RWA Technology ====================
    const rwaTechnology = await prisma.docSection.create({
        data: {
            title: 'Understanding Real-World Assets (RWA)',
            content: `# Understanding Real-World Assets

## The Bridge Between Traditional Finance and DeFi

### What Are Real-World Assets?

RWAs are tangible assets outside the blockchain represented digitally through tokenization:

**Tangible Assets**: Real estate, equipment, commodities, collectibles, infrastructure

**Intangible Assets**: Debt instruments, equity, intellectual property, carbon credits, accounts receivable

### Why RWA Matters

**Global RWA Value**: $570+ trillion (real estate $330T, equities $100T, bonds $130T, gold $12T)

**Crypto Market**: ~$2 trillion

**Opportunity**: Tokenizing just 1% creates $5.7 trillion market

### Traditional Asset Problems

**High Barriers**: $50K-$1M+ minimums, accreditation requirements exclude 99% of investors

**Illiquidity**: 3-6 months to sell real estate, 7-10 year PE lock-ups, infrequent transactions, forced discounts

**Opacity**: No centralized pricing, hidden ownership, infrequent reporting, information asymmetry

**High Fees**: 5-6% broker fees, 2-4% management fees, total 20-40% over time

**Geographic Limits**: Regulatory restrictions, practical difficulties, currency risks

### How Tokenization Solves These

**Fractional Ownership**: Invest from $100, own pieces of multiple assets, flexible sizing

**24/7 Liquidity**: Trade anytime globally, instant settlement, AMMs for liquidity, low friction

**Complete Transparency**: On-chain ownership, immutable history, real-time reporting, public auditing

**Automated Compliance**: KYC/AML integration, jurisdiction rules, automatic enforcement

**Cost Reduction**: No middlemen, smart contract automation, economies of scale, 1% platform fee vs 2-20% traditional

### Market Projections

**Current**: $3B tokenized RWAs
**2027**: $100B+ (BCG forecast)
**2030**: $16 trillion
**Growth**: 300-500% annually

Major institutions (BlackRock, Franklin Templeton) actively entering market.

### Technical Implementation

**Blockchain**: Polygon L2 for speed and cost
**Standards**: ERC-20 tokens, EIP-2535 diamond
**Security**: Multi-sig, timelocks, audits, formal verification
**Oracles**: Chainlink for real-world data
**Storage**: IPFS for documents

### Legal Framework

**SPV Structure**: Bankruptcy-remote, clean ownership, tax efficient

**Securities Compliance**: Regulation D/A+, KYC/AML, disclosure requirements

**Investor Protection**: Clear terms, risk warnings, independent audits

### The Future

Tokenization represents fundamental shift in ownership, investment, and value transfer - the future of finance is tokenized!`,
            type: 'Whitepaper',
            order: 4,
            isPublished: true,
            publishedAt: new Date('2024-01-22'),
            views: 6892
        }
    });

    await prisma.docSection.create({
        data: {
            title: 'Asset Tokenization Process',
            content: `# Asset Tokenization Process

## From Physical to Digital

### Complete Tokenization Lifecycle

**Phase 1**: Asset identification and acquisition
**Phase 2**: Legal structure creation
**Phase 3**: Technical implementation
**Phase 4**: Regulatory compliance
**Phase 5**: Token distribution
**Phase 6**: Ongoing operations

### Phase 1: Asset Acquisition

**Sourcing Process**: Market opportunity ID, quality assessment, financial DD, title verification

**Due Diligence**:
- Professional appraisal
- Condition inspection
- Market demand analysis
- Tenant creditworthiness
- Legal compliance review
- Insurance requirements

**Selection Criteria**: Income potential, market liquidity, maintenance needs, tech risk, regulatory environment

### Phase 2: Legal Structure

**SPV Formation**: Create LLC/Corporation, transfer asset to SPV, define ownership structure

**Documentation**:
- Operating agreements
- Token offering documents
- Investor rights definitions
- Distribution mechanisms
- Governance structures
- Exit provisions

**Regulatory**: Securities compliance, KYC/AML, accreditation, disclosures, reporting

### Phase 3: Technical Implementation

**Smart Contract Architecture**:

**Token Contract** (ERC-20): Fractional ownership, transfer restrictions, dividend distribution, voting rights

**Asset Registry**: Physical asset representation, metadata storage, ownership tracking, status updates

**Treasury Manager**: Revenue collection, distribution calculations, fee management, reserve funds

**Governance**: Proposal creation, voting mechanisms, execution functions, emergency controls

### Phase 4: Distribution

**Offering Preparation**: Marketing materials, investor education, platform integration, pricing

**Distribution Methods**: Direct platform sales, whitelist allocations, public offerings, private placements

**Investor Onboarding**: KYC verification, wallet setup, education, risk disclosures, terms acceptance

### Phase 5: Operations

**Asset Management**: Performance monitoring, maintenance coordination, tenant relations, insurance management

**Token Operations**: Distribution processing, secondary market support, investor communications, compliance monitoring

**Performance Tracking**: Financial metrics, operational KPIs, investor satisfaction, risk assessments

### Security & Quality Assurance

**Smart Contract Audits**: CertiK, Quantstamp audits, penetration testing, formal verification

**Testing**: Unit testing, integration testing, UAT, performance testing, disaster recovery

**Risk Management**: Operational, technical, regulatory, market, liquidity risk mitigation

### Case Study: CAT 320 Excavator

**Acquisition**: $250K purchase, professional appraisal, tenant secured
**Legal**: Delaware LLC SPV, investor agreements, compliance confirmed
**Tokenization**: 250,000 tokens minted, contracts deployed
**Distribution**: Fully funded in 48 hours, 847 investors
**Operations**: Monthly distributions $3,750, 99.2% collection rate
**Results**: 12.3% IRR after 18 months, zero defaults

The tokenization process transforms illiquid assets into accessible, tradeable digital securities!`,
            parentId: rwaTechnology.id,
            type: 'Whitepaper',
            order: 0,
            isPublished: true,
            publishedAt: new Date('2024-01-23'),
            views: 3892
        }
    });

    // ==================== 一级栏目：API Documentation ====================
    const apiDoc = await prisma.docSection.create({
        data: {
            title: 'API Authentication Guide',
            content: `# API Authentication Guide

## Secure Access to WLF API

### Overview

Wealth Link Finance API uses JWT (JSON Web Tokens) for authentication. All requests must include valid token.

### Getting API Key

**For Administrators**: Admin panel → Settings → API Keys → Generate New Key (save securely!)

**For Users**: Connect wallet → Sign message → Receive JWT token (24h expiration)

### Authentication Methods

#### Wallet Signature (Web3)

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
  "token": "eyJhbGci...",
  "expiresIn": "24h"
}

#### Admin Login

POST /api/auth/admin
Content-Type: application/json

Body:
{
  "username": "admin",
  "password": "your_secure_password"
}

### Using Tokens

Include in Authorization header:

GET /api/equipment/list
Authorization: Bearer eyJhbGci...

### Token Payload

Decoded JWT contains:
- id: user_id
- address: wallet address
- userType: INVESTOR
- iat: issued at timestamp
- exp: expiration timestamp

### Security Best Practices

**DO**:
- Store tokens securely (httpOnly cookies)
- Implement token refresh logic
- Use HTTPS only
- Set short expiration times
- Invalidate tokens on logout

**DON'T**:
- Share your API key
- Commit tokens to version control
- Use HTTP (unencrypted)
- Store in localStorage for sensitive ops
- Ignore token expiration

### Rate Limiting

- General Endpoints: 100 requests/minute
- Auth Endpoints: 10 requests/minute
- Write Operations: 50 requests/minute

Response headers show limits:
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 87
X-RateLimit-Reset: 1706789999

### Error Codes

| Code | Meaning | Solution |
|------|---------|----------|
| 401 | Unauthorized | Check token validity |
| 403 | Forbidden | Insufficient permissions |
| 429 | Too Many Requests | Slow down |
| 500 | Server Error | Contact support |

### Example: Complete Auth Flow

JavaScript example:
1. Connect wallet and get address
2. Get challenge message
3. Sign message with wallet
4. Send to /api/auth endpoint
5. Receive token
6. Use token in Authorization header

For support: api-support@wealthlink.finance`,
            type: 'API Docs',
            order: 5,
            isPublished: true,
            publishedAt: new Date('2024-01-25'),
            views: 3421
        }
    });

    await prisma.docSection.create({
        data: {
            title: 'API Endpoints Reference',
            content: `# API Endpoints Reference

## Complete API Documentation

### Equipment Endpoints

**GET /api/equipment/list**
List all available equipment

Query Parameters:
- status: AVAILABLE, LEASED, RETIRED
- category: construction, agriculture, industrial
- minAPY: minimum APY filter
- maxPrice: maximum price filter
- page: page number
- limit: items per page

**GET /api/equipment/:id**
Get equipment details including tenant info, lease terms, performance metrics

**POST /api/equipment/:id/invest**
Invest in equipment

Body:
- amount: investment amount in USDRWA
- acceptTerms: boolean

### Fund Endpoints

**GET /api/funds/list**
List all available funds with performance metrics

**GET /api/funds/:id**
Get detailed fund information including holdings, allocations, historical performance

**POST /api/funds/:id/invest**
Invest in fund

**POST /api/funds/:id/redeem**
Request redemption

### Portfolio Endpoints

**GET /api/portfolio**
Get user's complete portfolio including all equipment and fund positions

**GET /api/portfolio/distributions**
Get distribution history with pagination

**GET /api/portfolio/performance**
Get performance analytics and returns

### User Endpoints

**GET /api/user/profile**
Get user profile and KYC status

**PUT /api/user/profile**
Update user profile

**POST /api/user/kyc**
Submit KYC documentation

### Transaction Endpoints

**GET /api/transactions**
Get transaction history

**GET /api/transactions/:hash**
Get specific transaction details

### Wallet Endpoints

**GET /api/wallet/balance**
Get USDRWA and token balances

**POST /api/wallet/swap**
Swap tokens (USDC → USDRWA)

### Response Format

All endpoints return JSON:

Success:
{
  "success": true,
  "data": { ... }
}

Error:
{
  "success": false,
  "error": "Error message",
  "details": "Additional info"
}

### Pagination

Paginated endpoints return:
{
  "success": true,
  "data": {
    "items": [...],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 100,
      "pages": 10
    }
  }
}

### Webhooks

Subscribe to events:
- equipment.invested
- distribution.received
- equipment.status.changed
- fund.nav.updated

Configure webhooks in settings panel.

### SDK Support

Official SDKs:
- JavaScript/TypeScript: @wealthlink/sdk
- Python: wealthlink-sdk
- Go: github.com/wealthlink/go-sdk

Complete API reference: docs.wealthlink.finance/api`,
            parentId: apiDoc.id,
            type: 'API Docs',
            order: 0,
            isPublished: true,
            publishedAt: new Date('2024-01-26'),
            views: 2543
        }
    });

    // ==================== 一级栏目：Security & Compliance ====================
    const security = await prisma.docSection.create({
        data: {
            title: 'Security & Compliance',
            content: `# Security & Compliance

## Protecting Your Investments

### Platform Security

**Smart Contract Security**:
- Multiple audits by CertiK and Quantstamp
- Formal verification of critical functions
- Bug bounty program ($50K max)
- Continuous monitoring and alerts
- Emergency pause functionality
- Gradual rollout approach

**Infrastructure Security**:
- Multi-signature wallets (3-of-5)
- Timelocks on critical operations (48h)
- Rate limiting and DDoS protection
- Encrypted data at rest and transit
- Regular penetration testing
- 24/7 security monitoring

**Asset Security**:
- Comprehensive insurance on all equipment
- Legal title protection
- Professional custody arrangements
- Regular audits and inspections
- Secure document storage (IPFS)

### Regulatory Compliance

**Securities Compliance**:
- Regulation D/A+ compliance (US)
- KYC/AML procedures
- Accredited investor verification
- Disclosure requirements
- Ongoing reporting obligations

**Global Compliance**:
- EU: MiFID II compliance
- UK: FCA regulations
- Singapore: MAS guidelines
- Jurisdiction-specific adaptations

**Tax Reporting**:
- Form 1099 (US investors)
- W-8BEN (international)
- Automated tax documents
- Cost basis tracking
- Transaction reporting

### KYC/AML Process

**Identity Verification**:
- Government ID verification
- Facial recognition
- Address confirmation
- Source of funds check
- Ongoing monitoring

**Sanctions Screening**:
- OFAC list checking
- UN sanctions compliance
- EU sanctions compliance
- Automatic address blocking

### Data Protection

**Privacy Measures**:
- GDPR compliance
- CCPA compliance
- Encryption at rest
- Encryption in transit
- Minimal data collection
- Right to deletion

**Data Security**:
- Secure data centers
- Regular backups
- Disaster recovery plans
- Access controls
- Audit logging

### Insurance Coverage

**Asset Insurance**:
- Property damage coverage
- Theft protection
- Liability coverage
- Business interruption
- Legal expense coverage

**Platform Insurance**:
- Smart contract insurance
- Cybersecurity insurance
- Professional liability
- Directors and officers

### User Responsibilities

**Security Best Practices**:
- Secure your wallet properly
- Use hardware wallet for large amounts
- Never share private keys/seed phrase
- Verify all transaction details
- Use strong unique passwords
- Enable 2FA everywhere

**Due Diligence**:
- Understand investment risks
- Read all documentation
- Don't invest more than you can afford to lose
- Diversify your portfolio
- Monitor your investments

### Incident Response

**If Security Issue**:
1. Immediate alert to security team
2. Investigation and containment
3. User notification if affected
4. Remediation and fixes
5. Post-incident review
6. Preventive measures

**Contact Security**: security@wealthlink.finance

### Compliance Certifications

- SOC 2 Type II (in progress)
- ISO 27001 (planned 2025)
- PCI DSS (for payment processing)
- Smart contract audits publicly available

Your security and compliance are our top priorities!`,
            type: 'User Guide',
            order: 6,
            isPublished: true,
            publishedAt: new Date('2024-01-30'),
            views: 1876
        }
    });

    console.log('✅ Documentation structure created successfully!');

    // 统计信息
    const sectionCount = await prisma.docSection.count();
    const parentSections = await prisma.docSection.count({
        where: { parentId: null }
    });
    const childSections = await prisma.docSection.count({
        where: { parentId: { not: null } }
    });
    const totalViews = await prisma.docSection.aggregate({
        _sum: { views: true }
    });

    console.log('\n📊 Seed Summary:');
    console.log(`   Total Sections (Documents): ${sectionCount}`);
    console.log(`   - First Level: ${parentSections}`);
    console.log(`   - Second Level: ${childSections}`);
    console.log(`   Total Views: ${totalViews._sum.views || 0}`);
    console.log(`   Average Content Length: ~5000-8000 characters per document`);

    console.log('\n✨ Documentation seed completed with new architecture!');
    console.log('📄 Each section now represents a complete document');

    await prisma.$disconnect();
}

main()
    .catch((e) => {
        console.error('❌ Error seeding documentation:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
