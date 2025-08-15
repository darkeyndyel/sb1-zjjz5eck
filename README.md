# Rising International Site Demo

A comprehensive site demo built with Next.js, Supabase, and modern web technologies. Features advanced compensation plans, real-time genealogy tracking, and professional admin controls.

## 🚀 Features

### Core Demo Features
- **Multi-Slot System**: Users can purchase multiple slots with automatic naming
- **Binary Tree Structure**: Sophisticated genealogy system with left/right placement
- **Slot Activation**: Automatic activation when threshold requirements are met
- **Unilevel Spillover**: Global income distribution system with daily/lifetime caps
- **Pairing Bonuses**: Binary pairing system with flushing and carry-over logic

### Admin Features
- **Real-time Dashboard**: KPI tracking and system monitoring
- **System Configuration**: Dynamic comp-plan settings and thresholds
- **User Management**: Complete user and slot oversight
- **Payout Management**: Weekly payout request processing
- **Global Messaging**: System-wide announcements and notifications

### Technical Features
- **Next.js 13**: Modern React framework with App Router
- **Supabase Integration**: PostgreSQL database with real-time subscriptions
- **Authentication**: Secure auth with row-level security (RLS)
- **Responsive Design**: Mobile-first with dark theme and neon accents
- **TypeScript**: Full type safety throughout the application

## 🛠 Tech Stack

- **Framework**: Next.js 13 (React 18)
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI + shadcn/ui
- **Icons**: Lucide React
- **Deployment**: Vercel
- **Language**: TypeScript

## 📦 Installation

1. **Clone the repository**
   ```bash
   git clone [repository-url]
   cd rising-international-mlm
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```
   Fill in your Supabase credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
   ```

4. **Set up the database**
   - Create a new Supabase project
   - Run the migration file: `supabase/migrations/create_mlm_schema.sql`
   - This will create all tables, RLS policies, and business logic functions

5. **Run the development server**
   ```bash
   npm run dev
   ```

6. **Access the application**
   - Open [http://localhost:3000](http://localhost:3000)
   - Register a new account or login
   - The first user can be made admin by updating the `is_admin` field in the database

## 🏗 Database Schema

### Core Tables
- `user_profiles` - Extended user information
- `slots` - User slots with activation status
- `slot_genealogy` - Binary tree structure
- `earnings` - All earnings records
- `payout_requests` - Withdrawal requests
- `system_settings` - Configuration
- `global_messages` - Announcements

### Business Logic
- Automatic slot activation triggers
- Spillover calculation functions
- Pairing bonus processing
- Genealogy placement algorithms

## 🎯 MLM Compensation Plan
## 🎯 Demo Compensation Plan

### Unilevel (Spillover) System
- **Trigger**: Every new slot activation globally
- **Rate**: ₱10 per active slot (configurable)
- **Daily Cap**: ₱500 per slot per day
- **Lifetime Cap**: ₱5,000 per slot (slot becomes "matured")
- **Distribution**: Automatic to all active slots

### Binary Pairing System
- **Rate**: ₱100 per left+right pair (configurable)
- **Daily Cap**: Up to 10 paid pairs per slot (₱1,000/day)
- **Flushing**: Excess pairs and unmatched points are flushed daily
- **Carry-over**: Unmatched points carry to next day if under cap

### Activation Requirements
- **Default**: 1 left + 1 right downline (configurable)
- **Placement**: Automatic binary tree placement with spillover
- **Naming**: Auto-naming: "Name", "Name 2", "Name 3", etc.

## 👑 Admin Features

### System Configuration
- Enable/disable compensation plans
- Adjust rates, caps, and thresholds
- Modify activation requirements
- Configure flushing behavior

### Management Tools
- User and slot management
- Payout request approval
- Global messaging system
- Data export (CSV)
- Real-time KPI dashboard

## 🔐 Security

### Row Level Security (RLS)
- All tables protected with RLS policies
- Users can only access their own data
- Admin-only access for system management
- Service role for automated processes

### Authentication
- Supabase Auth integration
- Email/password authentication
- Secure session management
- Admin role verification

## 📱 Mobile-First Design

### Responsive Features
- Sliding drawer navigation on mobile
- Desktop sidebar navigation
- Optimized touch interactions
- Progressive web app ready

### Dark Theme
- Modern dark theme with neon-green accents
- Glass-morphism effects
- Smooth animations and transitions
- Professional gradient backgrounds

## 🚀 Deployment

### Vercel (Recommended)
1. Connect your GitHub repository to Vercel
2. Add environment variables in Vercel dashboard
3. Deploy automatically on push to main branch

### Manual Deployment
```bash
npm run build
npm run start
```

## 🧪 Testing

Run the test suite:
```bash
npm run test
```

Watch mode for development:
```bash
npm run test:watch
```

## 📈 Business Logic

### Spillover Processing
- Monitors slot activations globally
- Triggers spillover every N activations
- Respects daily and lifetime caps
- Automatically matures slots at cap

### Pairing Calculations
- Calculates pairs from left/right points
- Processes daily with configurable caps
- Handles flushing and carry-over logic
- Maintains genealogy integrity

### Tree Placement
- Breadth-first search for optimal placement
- Automatic spillover to available positions
- Maintains binary tree structure
- Updates genealogy counts automatically

## 🔧 Maintenance

### Daily Tasks
- Process pairing bonuses
- Handle spillover distributions
- Update user balances
- Process payout requests

### Weekly Tasks
- Payout request cutoffs (Fridays 8PM)
- Generate earning reports
- System health checks

## 📊 Analytics & Reporting

### KPI Dashboard
- Total users and slots
- Active slot counts
- Earnings summaries
- Payout statistics

### Export Features
- User data (CSV)
- Slot genealogy
- Earnings reports
- Payout history

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is proprietary software. All rights reserved.

## 📞 Support

For technical support or business inquiries, please contact the development team.

---

**Rising International Site Demo** - Built for scale, designed for success.