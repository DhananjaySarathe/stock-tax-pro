# StockTax Pro.

> A comprehensive tax planning platform for Indian stock traders and investors

**StockTax Pro** is a web-based application that simplifies capital gains tax calculation for Indian traders. It automatically calculates STCG, LTCG, Intraday, and F&O taxation, provides detailed tax analysis, identifies tax-saving opportunities, and generates ITR-ready reports.

---

## 🎯 Overview

StockTax Pro eliminates the complexity of manual tax calculations for stock trading. Upload your trading documents, and the app instantly:
- Calculates your complete tax liability following Indian tax rules
- Breaks down taxes by category (STCG, LTCG, Intraday, F&O)
- Identifies tax-loss harvesting opportunities
- Manages carry-forward losses
- Generates ITR summaries for tax filing
- Provides year-over-year comparisons

**Perfect for**: Day traders, swing traders, long-term investors, and anyone trading stocks in India.

---

## ✨ Key Features

### 📊 Tax Calculation
- **STCG (Short-Term Capital Gains)**: 20% tax (holding period < 1 year)
- **LTCG (Long-Term Capital Gains)**: 12.5% tax with ₹1,25,000 annual exemption
- **Intraday Trading**: 30% slab rate treatment
- **F&O (Derivatives)**: 30% slab rate treatment
- **Automatic Cost Basis**: Includes grandfathering rules (Jan 31, 2018 valuation)
- **Loss Adjustment**: Nets losses against gains within categories

### 📁 Document Processing
- **P&L File Upload**: Parse trading P&L from broker reports
- **Demat Portfolio**: Import current holdings from DP statements
- **Carry Forward Losses**: Input and track historical losses
- **Multi-Year Support**: Handle data across financial years

### 📈 Dashboard & Reports
- **Overview Dashboard**: KPIs, tax breakdown, monthly P&L, action items
- **STCG/LTCG Analysis**: Detailed breakdown by holding period
- **Tax by Category**: Filter and analyze by trade type
- **Tax Loss Harvesting**: Identify and quantify harvesting opportunities
- **Carry Forward Management**: Track losses across years
- **Tax Simulation**: What-if analysis for different scenarios
- **ITR Summary**: Generate tax schedules for filing
- **Year Comparison**: Analyze trends across financial years
- **Interactive Charts**: Pie charts, bar charts, and trend visualizations

### 💡 Smart Features
- **Automatic Tax Classification**: AI-powered trade categorization
- **Loss Harvesting Recommendations**: Find opportunities to reduce taxes
- **Exemption Tracking**: Monitor remaining ₹1,25,000 LTCG exemption
- **Action Items**: Get personalized recommendations
- **Real-time Calculations**: Results update instantly as you modify data

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18 + TypeScript |
| **Build** | Vite |
| **Styling** | Tailwind CSS |
| **UI Components** | shadcn/ui (Radix UI) |
| **Charts** | Recharts |
| **State** | Zustand |
| **Forms** | React Hook Form |
| **Routing** | React Router v6 |
| **Testing** | Vitest |
| **Linting** | ESLint |

---

## 📋 Requirements

- **Node.js**: v16 or higher
- **npm/yarn/pnpm**: Latest version
- **Browser**: Modern browser supporting ES2020+

---

## 🚀 Getting Started

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd stock-tax-pro

# Install dependencies
npm install
# or
yarn install
# or
pnpm install
```

### Development

```bash
# Start development server
npm run dev
# or
yarn dev

# The app will be available at http://localhost:5173
```

### Build for Production

```bash
# Build optimized version
npm run build
# or
yarn build

# Preview production build locally
npm run preview
```

### Testing

```bash
# Run tests once
npm run test

# Run tests in watch mode
npm run test:watch
```

---

## 📁 Project Structure

```
stock-tax-pro/
├── src/
│   ├── components/           # Reusable React components
│   │   ├── ui/              # shadcn/ui components
│   │   ├── ChartTooltipCustom.tsx
│   │   ├── CountUpNumber.tsx
│   │   ├── GlowCard.tsx
│   │   ├── HarvestSlider.tsx
│   │   ├── MoneyDisplay.tsx
│   │   ├── NavLink.tsx
│   │   ├── SectionHeader.tsx
│   │   └── TaxBadge.tsx
│   ├── pages/               # Page components
│   │   ├── Landing.tsx      # Home/landing page
│   │   ├── Upload.tsx       # Document upload page
│   │   ├── DashboardLayout.tsx  # Dashboard layout
│   │   └── dashboard/       # Dashboard sub-pages
│   │       ├── Overview.tsx
│   │       ├── StcgLtcg.tsx
│   │       ├── Categories.tsx
│   │       ├── Harvesting.tsx
│   │       ├── CarryForward.tsx
│   │       ├── Simulation.tsx
│   │       ├── ItrSummary.tsx
│   │       ├── YearComparison.tsx
│   │       └── Guide.tsx
│   ├── lib/                 # Utility functions & business logic
│   │   ├── types.ts         # TypeScript type definitions
│   │   ├── taxEngine.ts     # Tax calculation engine
│   │   ├── pnlParser.ts     # P&L file parser
│   │   ├── dpParser.ts      # DP statement parser
│   │   ├── angelOneParser.ts  # Broker-specific parser
│   │   ├── mockData.ts      # Sample data generation
│   │   └── utils.ts         # Helper utilities
│   ├── hooks/               # Custom React hooks
│   │   ├── use-toast.ts
│   │   └── use-mobile.tsx
│   ├── store/               # State management
│   │   └── useStore.ts      # Zustand store for app state
│   ├── test/                # Test files
│   │   ├── setup.ts
│   │   └── example.test.ts
│   ├── App.tsx              # Main app component
│   ├── main.tsx             # Entry point
│   ├── App.css
│   └── index.css
├── public/                  # Static assets
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.ts
├── postcss.config.mjs
└── eslint.config.js
```

---

## 🔑 Core Components

### Tax Engine (`lib/taxEngine.ts`)
Handles all tax calculations:
- STCG/LTCG classification
- Tax rate application
- Loss adjustment
- Grandfathering calculations
- Turnover assessment

### Parsers
- **PnL Parser**: Extracts trades from Excel P&L reports
- **DP Parser**: Parses PDF demat portfolio statements
- **Angel One Parser**: Broker-specific format support

### State Management (`store/useStore.ts`)
Manages application state:
- Uploaded trades and holdings
- Computed tax summary
- Carry-forward losses
- UI state

### Dashboard Pages
- **Overview**: KPI metrics and charts
- **STCG/LTCG**: Detailed gains/losses breakdown
- **Categories**: Analysis by trade type
- **Harvesting**: Loss harvesting opportunities
- **Carry Forward**: Loss tracking across years
- **Simulation**: What-if analysis
- **ITR Summary**: Tax filing schedules
- **Year Comparison**: Historical trends
- **Guide**: Tax education and compliance

---

## 📊 Data Flow

```
User Document Upload
    ↓
File Parsing (pnlParser, dpParser)
    ↓
Trade Data Processing
    ↓
Tax Calculation Engine
    ↓
Zustand Store Update
    ↓
Dashboard Rendering with Charts
    ↓
Tax Reports & Analysis
```

---

## 🎨 Styling

The project uses **Tailwind CSS** for styling with:
- Custom color scheme for financial app
- Responsive design (mobile, tablet, desktop)
- Dark mode support via CSS variables
- Grid-based layout system
- Custom utility classes

---

## 🧪 Testing

Tests are written using **Vitest**:

```bash
# Run all tests
npm run test

# Watch mode
npm run test:watch
```

Test files are organized by feature in `src/test/`.

---

## 🔒 Data Security

- **Client-Side Processing**: All calculations happen in the browser
- **No Backend Dependency**: No server required for tax calculations
- **Local Storage**: User data stored locally in browser
- **No Data Transmission**: Files are never sent to external servers

---

## 🤝 Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📝 License

This project is licensed under the MIT License - see LICENSE file for details.

---

## 🐛 Known Issues & Limitations

- DP statement parsing works with specific broker formats
- Tax rules are as per current Indian tax law (FY 2024-25)
- Manual adjustment needed for non-standard trade types
- Session data is lost on page refresh (can be improved with localStorage)

---

## 🚧 Future Enhancements

- [ ] Authentication & cloud sync
- [ ] Support for more broker formats
- [ ] Automated dividend tracking
- [ ] Foreign exchange trading support
- [ ] Portfolio performance metrics
- [ ] Tax optimization algorithms
- [ ] Integration with tax filing platforms
- [ ] Mobile app version

---

## 📞 Support

For issues, bugs, or feature requests:
1. Check existing issues on GitHub
2. Create a detailed issue with reproduction steps
3. Include error messages and browser information

---

## 📚 Resources

- [Indian Income Tax Act - Capital Gains](https://www.incometaxindia.gov.in)
- [Tax News & Updates](https://www.incometax.gov.in)
- [Stock Brokers Association](https://www.sba-india.org)

---

## 👨‍💻 Development Tips

### Debugging
- React DevTools: Browser extension for component inspection
- Redux DevTools: Check store state
- Network Tab: Monitor API calls
- Console: Check for any errors

### Code Style
- ESLint auto-formatting on save
- Follow TypeScript strict mode
- Use meaningful variable names
- Add comments for complex logic

### Performance
- React.memo for expensive components
- Code splitting for pages
- Lazy loading for routes
- Chart optimization for large datasets

---

## 🎉 Acknowledgments

- [shadcn/ui](https://ui.shadcn.com/) - Beautiful component library
- [Recharts](https://recharts.org/) - Charting library
- [Tailwind CSS](https://tailwindcss.com/) - Styling framework
- [Radix UI](https://www.radix-ui.com/) - Accessible primitives
- Indian traders and investors who inspired this project

---

**Built with ❤️ for Indian traders and investors**

Last Updated: March 2026

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)
