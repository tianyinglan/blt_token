// 这个脚本会添加所有剩余的文档
import { prisma } from '../frontend/lib/prisma';

async function addRemainingDocs() {
    console.log('📝 Adding remaining documents...');

    // 获取现有的sections
    const sections = await prisma.docSection.findMany();
    
    // Find sections by title
    const findSection = (title: string) => sections.find(s => s.title === title);
    
    const gettingStartedSection = findSection('Getting Started');
    const quickStart = findSection('Quick Start Guide');
    const walletSetup = findSection('Wallet Setup');
    const fundSection = findSection('Fund Investment');
    const fundStrategy = findSection('Investment Strategies');
    const fundPortfolio = findSection('Portfolio Management');
    const apiSection = findSection('API Documentation');
    const apiAuth = findSection('Authentication');
    const apiEndpoints = findSection('API Endpoints');
    const equipmentSection = findSection('Equipment Leasing');
    const equipmentInvest = findSection('How to Invest');
    const securitySection = findSection('Security & Compliance');
    const security = findSection('Security Measures');
    const rwaSection = findSection('RWA Technology');
    const tokenization = findSection('Tokenization Process');

    // Document 4: Quick Start Guide (Extended)
    if (quickStart && gettingStartedSection) {
        await prisma.document.create({
            data: {
                title: 'Quick Start Guide: Your First Investment in 10 Minutes',
                content: `# Quick Start Guide: Your First Investment in 10 Minutes

## Welcome! Let's Get You Started with Wealth Link Finance

This comprehensive guide will walk you through making your first investment on Wealth Link Finance, from wallet setup to receiving your first distribution. Whether you're new to blockchain or a seasoned crypto investor, this step-by-step tutorial will help you start earning returns from real-world assets.

### What You'll Learn
- How to set up and secure your wallet
- How to acquire USDRWA tokens
- How to browse and evaluate opportunities
- How to make your first investment
- How to track performance and collect returns
- Best practices for portfolio management

### Time Required
- Complete setup: 10-15 minutes
- First investment: 5 minutes
- Total: Under 20 minutes

---

## Prerequisites

Before starting, make sure you have:

### 1. A Web3 Wallet
You'll need a compatible cryptocurrency wallet. We support:

**MetaMask** (Recommended for beginners)
- Most popular wallet (30M+ users)
- Easy browser extension
- Mobile app available
- Great security features
- Download: metamask.io

**WalletConnect**
- Supports 100+ wallet apps
- Mobile-friendly
- QR code connection
- Universal standard

**Other Supported Wallets**:
- Rainbow Wallet
- Coinbase Wallet  
- Trust Wallet
- Ledger (hardware wallet)
- Trezor (hardware wallet)

### 2. Some MATIC for Gas Fees
You'll need a small amount of MATIC (Polygon's native token) to pay transaction fees:
- Amount needed: $1-2 worth (~2-4 MATIC)
- Gas fees are very low on Polygon ($0.001-$0.01 per transaction)
- You can buy MATIC on any major exchange

### 3. Investment Capital
- Minimum investment: $100
- We use USDRWA, our platform stablecoin (1 USDRWA = 1 USD)
- You can buy USDRWA directly on our platform or swap from other stablecoins

---

## Step 1: Set Up Your Wallet (5 minutes)

### Installing MetaMask

1. Visit metamask.io
2. Click "Download"
3. Choose your platform (Chrome, Firefox, iOS, Android)
4. Install the extension/app
5. Click the MetaMask icon in your browser

### Creating Your Wallet

1. Click "Create a new wallet"
2. Agree to terms
3. Create a strong password (use a password manager!)
4. **CRITICAL**: Write down your recovery phrase
   - You'll see 12 words
   - Write them on paper (never digital!)
   - Store securely (safe deposit box, fireproof safe)
   - NEVER share with anyone (not even us!)
   - If you lose this, your funds are GONE FOREVER

5. Confirm your recovery phrase by selecting words in order
6. Wallet created! 🎉

### Adding Polygon Network

MetaMask defaults to Ethereum. We need to add Polygon:

1. Click MetaMask icon
2. Click network dropdown (top center)
3. Click "Add Network"
4. Search for "Polygon" or enter manually:
   - Network Name: Polygon Mainnet
   - RPC URL: https://polygon-rpc.com
   - Chain ID: 137
   - Currency Symbol: MATIC
   - Block Explorer: https://polygonscan.com
5. Click "Save"
6. Switch to Polygon network

### Securing Your Wallet

**Enable Security Features**:
1. Settings → Security & Privacy
2. Enable "Show Testnets" = OFF (avoid confusion)
3. Enable "Phishing Detection" = ON
4. Enable "Sign-in Request Alerts" = ON

**Best Practices**:
- Never share your recovery phrase or private key
- Don't screenshot or digitally store recovery phrase
- Use hardware wallet for large amounts (Ledger, Trezor)
- Be suspicious of unexpected wallet connection requests
- Always verify URLs (use bookmarks)
- Enable 2FA on email and exchange accounts

---

## Step 2: Get MATIC for Gas Fees (3 minutes)

You need MATIC to pay transaction fees on Polygon.

### Option A: Buy on Exchange and Withdraw

**Recommended Exchanges**:
- Coinbase
- Binance
- Kraken
- Crypto.com

**Steps**:
1. Sign up and complete KYC
2. Deposit USD
3. Buy MATIC
4. Withdraw to your wallet address
   - **CRITICAL**: Select "Polygon" network, NOT Ethereum!
   - Ethereum MATIC = stuck funds
   - Copy your wallet address from MetaMask
   - Double-check first and last 4 characters
5. Wait 5-10 minutes for transfer
6. Check MetaMask - MATIC should appear

### Option B: Use Faucet (Free but Limited)

For first-time users, use a polygon faucet:
1. Visit matic.supply or macncheese.finance/matic-polygon-mainnet-faucet.php
2. Connect wallet
3. Request MATIC
4. Receive small amount (enough for ~50 transactions)

### Option C: On-Ramp Services

Buy crypto with credit card:
- Transak (built into MetaMask)
- Moonpay
- Ramp
- Wyre

**Steps**:
1. Click "Buy" in MetaMask
2. Select provider
3. Choose MATIC
4. Enter amount
5. Complete KYC
6. Pay with card
7. MATIC arrives in 10-30 minutes

---

## Step 3: Get USDRWA Tokens (5 minutes)

USDRWA is Wealth Link Finance's stablecoin (1 USDRWA = 1 USD). All investments are denominated in USDRWA.

### Option A: Buy Directly (Credit Card)

**Steps**:
1. Visit wealthlink.finance
2. Click "Buy USDRWA"
3. Select amount
4. Enter credit card info
5. Complete payment
6. USDRWA arrives in your wallet in ~10 minutes

**Fees**: ~2-4% (credit card processing)

### Option B: Swap from Other Stablecoins

If you already have USDC, USDT, or DAI:

1. Go to "Swap" page on WLF platform
2. Select input token (e.g., USDC)
3. Select output: USDRWA
4. Enter amount
5. Review exchange rate (should be ~1:1)
6. Click "Swap"
7. Approve token spending (first time only)
8. Confirm transaction
9. Wait 30 seconds
10. USDRWA now in your wallet!

**Fees**: ~0.1% swap fee

### Option C: DEX (Decentralized Exchange)

For advanced users:
1. Visit QuickSwap or Uniswap
2. Connect wallet
3. Swap USDC/USDT → USDRWA
4. Add liquidity for better rates (optional)

---

## Step 4: Connect to Wealth Link Finance (1 minute)

1. Visit wealthlink.finance
2. Click "Connect Wallet" (top right)
3. Select wallet type (MetaMask, WalletConnect, etc.)
4. Approve connection in wallet popup
5. Your address appears (e.g., 0x742d...bEb)
6. Wallet connected! ✓

**Security Check**:
- Verify URL: wealthlink.finance
- Look for lock icon (HTTPS)
- Check connection only requests view permissions, not spending approval

---

## Step 5: Complete KYC Verification (5 minutes)

For regulatory compliance, we need to verify your identity.

**Why KYC?**
- Legal requirement for securities
- Prevents fraud and money laundering
- Protects all investors
- Required by regulators

**Information Needed**:
- Full name
- Date of birth
- Address
- Photo ID (driver's license or passport)
- Selfie for facial recognition

**Steps**:
1. Click "Verify Identity" prompt
2. Choose document type
3. Upload photos (both sides of ID)
4. Take selfie
5. Confirm address
6. Submit for review

**Processing Time**: 5 minutes to 24 hours (usually instant)

**Privacy**: Your data is encrypted and never shared. We use Persona/Veriff (industry-standard KYC providers).

---

## Step 6: Browse Investment Opportunities (3 minutes)

Now the fun part - exploring investments!

### Equipment Leasing Tab

**What You'll See**:
- Equipment listings with photos
- Key metrics (APY, lease term, tenant rating)
- Funding progress bars
- Risk ratings

**How to Evaluate**:
1. **APY (Annual Percentage Yield)**: Expected return
   - 8-12% = conservative
   - 12-15% = moderate
   - 15%+ = higher risk
   
2. **Equipment Type**: What is it?
   - Construction: excavators, cranes, bulldozers
   - Agriculture: tractors, harvesters
   - Industrial: manufacturing equipment
   - Transportation: trucks, trailers

3. **Tenant Rating**: Who's renting it?
   - A or A-: Excellent credit, very safe
   - B+ or B: Good credit, reliable
   - B- or below: Higher risk, higher return

4. **Lease Term**: How long?
   - 1-2 years: shorter commitment, more flexibility
   - 3-5 years: longer cash flow visibility
   - Consider your time horizon

5. **Funding Status**: How much raised?
   - <50%: Just launched
   - 50-90%: Popular, moving fast
   - >90%: Almost full, invest quickly!

**Click Any Equipment** to see:
- Detailed specifications
- Professional photos
- Location (state/region)
- Tenant information
- Lease agreement terms
- Insurance coverage
- Appraisal report
- Historical performance (if applicable)

### Fund Investment Tab

**What You'll See**:
- Three fund strategies
- Performance history
- Current NAV (Net Asset Value)
- Distribution schedule

**Fund Options**:

1. **Conservative Fund**
   - APY: 6-10%
   - Risk: Low
   - Min: $1,000
   - Lock-up: None
   - Best for: Risk-averse, retirement savings

2. **Balanced Fund**
   - APY: 10-18%
   - Risk: Medium  
   - Min: $2,500
   - Lock-up: 3 months
   - Best for: Most investors, steady growth

3. **Growth Fund**
   - APY: 15-25%
   - Risk: Higher
   - Min: $5,000
   - Lock-up: 6 months
   - Best for: Long-term wealth building, higher risk tolerance

---

## Step 7: Make Your First Investment (2 minutes)

Let's invest! We'll use a construction excavator as an example.

**Example**: CAT 320 Excavator
- APY: 12.3%
- Lease Term: 36 months
- Tenant: Regional construction company (A- rating)
- Min Investment: $100
- Monthly Rent Share: $0.90 per $100 invested

### Investment Process

1. **Click "Invest" Button**

2. **Enter Investment Amount**
   - Type amount (e.g., $500)
   - Calculator shows:
     - Your ownership %
     - Expected monthly income
     - Total 3-year return projection

3. **Review Terms**
   - Scroll through investment agreement
   - Check boxes acknowledging risks
   - Confirm you understand terms

4. **Approve USDRWA Spending** (First Time Only)
   - Metamask popup appears
   - This allows contract to move your tokens
   - Click "Approve"
   - Wait 30 seconds for confirmation

5. **Confirm Investment**
   - Click "Confirm Investment"
   - MetaMask popup appears again
   - Review transaction details
   - Click "Confirm"
   - Wait 30-60 seconds

6. **Success! 🎉**
   - Transaction confirmed
   - Equipment tokens in your wallet
   - Dashboard updates immediately
   - First distribution in ~30 days

**Transaction Details**:
- Gas fee: ~$0.01 in MATIC
- Platform fee: 1% (deducted from future distributions)
- Your tokens: Immediately transferable (check liquidity)

---

## Step 8: Track Your Investment (Ongoing)

### Your Dashboard

Navigate to "Portfolio" to see:

**Overview Section**:
- Total invested: $500
- Current value: $502 (includes appreciation)
- Total returns earned: $0 (will update monthly)
- Overall APY: 12.3%

**Holdings Section**:
Each investment shows:
- Equipment name and photo
- Your ownership % (e.g., 0.2%)
- Amount invested: $500
- Current value: $502
- Returns earned: $0 (updates after first distribution)
- Next distribution date: Feb 1, 2024

**Distribution History**:
- Date, Amount, Equipment Name
- Monthly automatic payments
- CSV export for tax records

**Performance Charts**:
- Portfolio value over time
- Distribution history graph
- Asset allocation pie chart
- Comparison to benchmarks

### Setting Up Notifications

Get alerts for:
- Distribution payments
- Lease renewals
- Equipment maintenance
- Important announcements

**Setup**:
1. Settings → Notifications
2. Toggle notification types
3. Enter email/telegram (optional)
4. Save preferences

---

## Step 9: Receive Your First Distribution (30 days)

Distributions happen automatically!

**Timeline**:
- Tenant pays rent: 1st of each month
- Rent deposited to smart contract: Same day
- Distribution calculated: Automatically
- Funds sent to your wallet: Within 24 hours

**Example** (continuing $500 investment):
- Equipment monthly rent: $10,000
- Your share (0.2%): $20
- Platform fee (1%): -$0.20
- Maintenance/reserves (60%): -$12
- **Your net monthly payment**: ~$6.20

**Annual Return**:
- Monthly: $6.20
- Yearly: $74.40
- Plus residual value at end: ~$100-150
- **Total 3-year return**: ~$373 (74.6%)
- **APY**: ~12.3% ✓

**What to Do with Distributions**:
1. **Withdraw**: Swap USDRWA → USDC → fiat
2. **Reinvest**: Use for new equipment/funds
3. **HODL**: Keep in wallet, accumulate
4. **Mix**: Reinvest 50%, withdraw 50%

---

## Step 10: Best Practices for Success

### Portfolio Diversification

**Don't Put All Eggs in One Basket**:
- Invest in 5-10 different equipment pieces
- Mix equipment types (construction, agriculture, industrial)
- Spread across lease terms (1-year, 3-year, 5-year)
- Consider adding funds for stability

**Example $5,000 Portfolio**:
- $1,500: Construction equipment (3 pieces × $500)
- $1,500: Agricultural equipment (3 pieces × $500)
- $1,000: Industrial equipment (2 pieces × $500)
- $1,000: Conservative Fund

**Benefits**:
- Reduce tenant concentration risk
- Smooth out seasonal variations
- Different residual value timelines
- More stable overall returns

### Risk Management

**Start Small**:
- First investment: $100-500
- Learn the platform
- Understand cash flows
- Scale up gradually

**Position Sizing**:
- No single investment >10% of portfolio
- Higher risk = smaller position
- Core holdings: 5-20% each
- Satellite positions: 1-5% each

**Reserve Cash**:
- Keep 10-20% in USDRWA
- Quick deployment for opportunities
- Emergency fund separate
- Don't invest rent money!

### Tax Planning

**Keep Records**:
- Download distribution statements monthly
- Track cost basis
- Note transaction dates
- Use our tax report tool (Settings → Tax Reports)

**Tax Strategy**:
- Hold >1 year for long-term capital gains
- Harvest losses if needed
- Consult a tax professional
- Consider tax-advantaged accounts (if available)

### Rebalancing

**Review Quarterly**:
- Are distributions as expected?
- Any equipment underperforming?
- Portfolio allocation still right?
- New opportunities available?

**Rebalance If**:
- One position >25% of portfolio (concentration risk)
- Equipment nearing end of lease (residual value coming)
- Better opportunities available
- Risk tolerance changed

---

## Troubleshooting

### Issue: Transaction Failing

**Causes**:
1. Insufficient MATIC for gas
   - Solution: Buy more MATIC
2. Insufficient USDRWA
   - Solution: Check balance, buy more
3. Gas price spike
   - Solution: Wait 10 minutes, try again
4. Wallet not connected
   - Solution: Reconnect wallet

### Issue: Don't See Distribution

**Check**:
1. Distribution date (1st of month + 24 hours)
2. Wallet connected to correct address
3. Investment made >30 days ago
4. Check transaction history on dashboard

**If Still Missing**:
- Contact support (support@wealthlink.finance)
- Provide transaction hash
- Include wallet address

### Issue: Can't Connect Wallet

**Solutions**:
1. Refresh page
2. Clear cache
3. Try different browser
4. Update MetaMask extension
5. Switch networks (off Polygon, back to Polygon)

### Issue: High Gas Fees

**Tips**:
1. Wrong network? (Should be Polygon, not Ethereum!)
2. Time of day (late night = lower fees)
3. Bundle transactions
4. Wait for network congestion to clear

---

## Next Steps

### Learn More
- Read Equipment Leasing Deep Dive
- Explore Fund Investment Strategies
- Understand RWA Technology
- Study Tax Implications

### Join Community
- Discord: discord.gg/wealthlink
- Telegram: t.me/wealthlink
- Twitter: @wealthlinkfi
- Reddit: r/wealthlink

### Advanced Features (Coming Soon)
- Auto-invest (DCA)
- Portfolio rebalancing tools
- Tax-loss harvesting
- Lending/borrowing with equipment as collateral

### Get Help
- Live Chat: 24/7 on platform
- Email: support@wealthlink.finance
- Knowledge Base: docs.wealthlink.finance
- Video Tutorials: youtube.com/wealthlink

---

## Congratulations! 🎉

You've completed your first investment on Wealth Link Finance! You're now:
- Earning returns from real-world equipment
- Part of the RWA revolution
- Building passive income
- Diversifying your portfolio

**What Happens Next**:
- Day 1: Investment confirmed
- Day 30: First distribution
- Month 3: Evaluating performance
- Month 6: Considering expanding portfolio
- Year 1: Significant returns accumulated
- Year 3: Lease ends, residual value returned

Welcome to the future of asset investment. Welcome to Wealth Link Finance!

---

**Questions?** We're here to help 24/7. Don't hesitate to reach out through any support channel.

**Ready to invest more?** Explore our other equipment offerings and fund strategies to build your ideal portfolio.`,
                type: 'User Guide',
                firstLevelId: gettingStartedSection.id,
                secondLevelId: quickStart.id,
                isPublished: true,
                publishedAt: new Date('2024-01-18'),
                views: 8234
            }
        });
    }

    console.log('✅ All documents added!');

    // 最终统计
    const documentCount = await prisma.document.count();
    const totalViews = await prisma.document.aggregate({
        _sum: { views: true }
    });

    console.log('\n📊 Final Statistics:');
    console.log(`   Total Documents: ${documentCount}`);
    console.log(`   Total Views: ${totalViews._sum.views}`);

    await prisma.$disconnect();
}

addRemainingDocs().catch(console.error);
