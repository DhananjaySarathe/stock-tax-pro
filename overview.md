# StockTax Pro - App Overview

## What is StockTax Pro?

**StockTax Pro** is a comprehensive tax planning and calculation platform specifically designed for Indian traders and investors. It simplifies the complex process of calculating and managing capital gains taxes on stock investments, helping you understand your tax liability, optimize tax payments, and make informed financial decisions.

---

## Key Features & Functionalities

### 1. **Document Upload & Processing**
   - **P&L File Upload**: Import your trading P&L reports (Excel/CSV format) directly from your broker
   - **Demat Portfolio (DP) Upload**: Upload your demat portfolio statements (PDF) to get current holdings
   - **Carry Forward Losses**: Input previous year losses that can be carried forward
   - **Multi-Year Support**: Handle multiple financial years of data
   - **Smart Parsing**: Automatically extracts and processes trade data from broker reports

### 2. **Tax Calculation Engine**
   The app automatically calculates your tax liability under Indian tax rules:
   
   - **Short-Term Capital Gains (STCG)**: 20% tax on gains from securities held less than 1 year
   - **Long-Term Capital Gains (LTCG)**: 12.5% tax on gains from securities held more than 1 year (with ₹1,25,000 annual exemption)
   - **Intraday Trading**: 30% tax on intraday trading profits (treated as business income)
   - **F&O (Futures & Options)**: 30% tax on derivatives trading profits
   - **Grandfathering Rules**: Automatic application of Jan 31, 2018 valuation rules for LTCG
   - **Loss Adjustment**: Net off losses against gains within the same category
   - **STT & Brokerage**: Accounts for Securities Transaction Tax and brokerage costs

### 3. **Interactive Dashboard**

#### Overview Section
   - **Total Tax Liability**: Your complete tax obligation at a glance
   - **Net Realized P&L**: Total profit/loss from all closed positions
   - **Tax Breakdown**: Visual pie charts showing tax distribution across STCG, LTCG, Intraday, and F&O
   - **Monthly P&L Visualization**: Track your performance throughout the financial year
   - **Action Items**: Get actionable recommendations based on your portfolio
   - **LTCG Exemption Tracking**: Monitor remaining exemption available

### 4. **Detailed Tax Analysis**

#### STCG/LTCG Analysis
   - Break down gains and losses by holding period
   - See individual trade details with tax impact
   - Identify which trades fall into which tax category
   - View detailed cost basis calculations

#### Tax by Category
   - Comprehensive view of all trading categories
   - Filter trades by type (Delivery, Intraday, F&O)
   - See win rate, average profits, and loss details by category
   - Compare performance across different trading styles

### 5. **Tax Loss Harvesting**
   - **Identify Losses**: Automatically find all unrealized losses in your portfolio
   - **Harvesting Opportunities**: Get recommendations on which positions to close for tax benefits
   - **Loss Adjustment**: See impact of harvesting on your total tax liability
   - **Carry Forward Planning**: Understand how harvested losses can reduce future year taxes

### 6. **Carry Forward Loss Management**
   - **Track Historical Losses**: Maintain records of losses from 2021-22 onwards
   - **Loss Utilization**: See which losses are being used in current year calculations
   - **Multi-Category Losses**: Manage STCL, LTCL, specified, and non-specified losses
   - **Future Planning**: Understand how losses can be used in subsequent years

### 7. **Tax Simulation & What-If Analysis**
   - **Simulate Scenarios**: Test different trading outcomes
   - **Exit Planning**: Understand tax impact before closing positions
   - **Portfolio Optimization**: Find optimal combinations of trades for tax efficiency
   - **Real-time Impact**: See immediate tax liability changes

### 8. **ITR Summary**
   - **Tax Schedule Preparation**: Auto-generate tax schedules for ITR filing
   - **Detailed Breakdowns**: See all required numbers for Schedule 112A
   - **Exemption Details**: Clear exemption calculations and utilization
   - **Compliance Ready**: All figures calculated per Indian tax regulations

### 9. **Tax Filing Guide**
   - **Educational Resource**: Step-by-step guidance on capital gains taxation
   - **ITR Instructions**: Help on filing relevant schedules in ITR
   - **Rule References**: Links to actual tax rules and notifications
   - **FAQ Section**: Common questions about capital gains tax
   - **Compliance Checklist**: Ensure you're following all regulations

---

## What Does It Generate?

### Reports & Outputs:

1. **Tax Summary Report**
   - Total tax liability breakdown
   - Category-wise tax amounts
   - Effective tax rate
   - Exemptions used

2. **Trade-Level Analysis**
   - Individual trade details with tax classification
   - Profit/loss per trade
   - Tax impact per trade
   - Holding period analysis

3. **Portfolio Report**
   - Current unrealized gains/losses
   - Harvesting opportunities
   - Overall portfolio composition
   - Risk assessment

4. **ITR Filing Summary**
   - Schedule 112A ready data
   - Exemption calculations
   - Loss adjustments
   - Carry forward losses

---

## Who Should Use StockTax Pro?

- **Individual Stock Traders**: Those doing frequent buying/selling of equity shares
- **Swing Traders**: Traders holding positions from days to weeks
- **Long-Term Investors**: Those with multi-year holding periods
- **F&O Traders**: Derivatives traders needing tax calculations
- **Portfolio Managers**: Managing multiple accounts
- **Tax Planners**: Professionals helping clients optimize taxes
- **Anyone with Indian Stock Market Exposure**: Understanding capital gains taxation

---

## Key Benefits

✅ **Accuracy**: Precise calculations following Indian tax rules  
✅ **Time-Saving**: Automate complex tax calculations  
✅ **Compliance**: Ensure your trades are tax-compliant  
✅ **Planning**: Identify tax-saving opportunities  
✅ **Transparency**: Understand exactly what you owe  
✅ **Easy Filing**: Generate ITR-ready reports  
✅ **Decision Making**: Analyze tax impact before executing trades  
✅ **Multi-Year Support**: Track and manage taxes across years  

---

## How It Works

1. **Upload** → Import your P&L and DP statements
2. **Analyze** → The app calculates your tax liability
3. **Explore** → Dive into detailed tax reports and breakdowns
4. **Optimize** → Identify tax harvesting and planning opportunities
5. **File** → Generate ITR-ready summaries for tax filing

---

## Technical Stack

Built with modern web technologies for fast, responsive performance:
- **Frontend Framework**: React with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui (Radix UI primitives)
- **Charts**: ApexCharts for data visualization
- **State Management**: Zustand for application state
- **Data Processing**: Custom parsers for broker-specific formats
- **Testing**: Vitest for unit and integration tests

---

## Recent Improvements

### Data Persistence ✨
- **Automatic Data Saving**: All imported trades, holdings, and carry-forward losses are automatically saved to browser storage
- **Session Continuity**: Your data persists across page reloads and browser sessions
- **No Re-import Required**: Once imported, your data is available every time you visit the dashboard
- **Clear Data Option**: One-click option to clear all data with confirmation dialog

### India Tax Compliance
- **Accurate Loss Offset Rules**: STCL (Short-term Capital Loss) correctly offsets STCG first, then LTCG; LTCL (Long-term Capital Loss) only offsets LTCG
- **Tax Loss Harvesting**: Advanced harvesting simulator with real-time impact calculation following Indian tax law
- **Intelligent Recommendations**: Smart prioritization of which positions to harvest for maximum tax benefit

### Enhanced User Interface
- **Collapsible Sidebar**: Compact navigation with icon-only mode and hover tooltips for better space utilization
- **Dark Theme Optimized**: Sleek dark interface with glow effects for better data visualization
- **Real-time Calculations**: Instant feedback on tax impact of any portfolio changes
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile devices

---

## Get Started

1. Navigate to the landing page
2. Click "Get Started Free" or "Try Demo"
3. Upload your trading documents (P&L and DP statements)
4. Access your personalized tax dashboard
5. Explore features and generate your tax reports

---

*StockTax Pro - Simplifying taxes for Indian traders and investors.*
