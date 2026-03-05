# 🚀 Welcome to Z.ai Code Scaffold

A modern, production-ready web application scaffold powered by cutting-edge technologies, designed to accelerate your development with [Z.ai](https://chat.z.ai)'s AI-powered coding assistance.

## ✨ Technology Stack

This scaffold provides a robust foundation built with:

### 🎯 Core Framework
- **⚡ Next.js 15** - The React framework for production with App Router
- **📘 TypeScript 5** - Type-safe JavaScript for better developer experience
- **🎨 Tailwind CSS 4** - Utility-first CSS framework for rapid UI development

### 🧩 UI Components & Styling
- **🧩 shadcn/ui** - High-quality, accessible components built on Radix UI
- **🎯 Lucide React** - Beautiful & consistent icon library
- **🌈 Framer Motion** - Production-ready motion library for React
- **🎨 Next Themes** - Perfect dark mode in 2 lines of code

### 📋 Forms & Validation
- **🎣 React Hook Form** - Performant forms with easy validation
- **✅ Zod** - TypeScript-first schema validation

### 🔄 State Management & Data Fetching
- **🐻 Zustand** - Simple, scalable state management
- **🔄 TanStack Query** - Powerful data synchronization for React
- **🌐 Fetch** - Promise-based HTTP request

### 🗄️ Database & Backend
- **🗄️ Prisma** - Next-generation TypeScript ORM
- **🔐 NextAuth.js** - Complete open-source authentication solution

### 🎨 Advanced UI Features
- **📊 TanStack Table** - Headless UI for building tables and datagrids
- **🖱️ DND Kit** - Modern drag and drop toolkit for React
- **📊 Recharts** - Redefined chart library built with React and D3
- **🖼️ Sharp** - High performance image processing

### 🌍 Internationalization & Utilities
- **🌍 Next Intl** - Internationalization library for Next.js
- **📅 Date-fns** - Modern JavaScript date utility library
- **🪝 ReactUse** - Collection of essential React hooks for modern development

## 🎯 Why This Scaffold?

- **🏎️ Fast Development** - Pre-configured tooling and best practices
- **🎨 Beautiful UI** - Complete shadcn/ui component library with advanced interactions
- **🔒 Type Safety** - Full TypeScript configuration with Zod validation
- **📱 Responsive** - Mobile-first design principles with smooth animations
- **🗄️ Database Ready** - Prisma ORM configured for rapid backend development
- **🔐 Auth Included** - NextAuth.js for secure authentication flows
- **📊 Data Visualization** - Charts, tables, and drag-and-drop functionality
- **🌍 i18n Ready** - Multi-language support with Next Intl
- **🚀 Production Ready** - Optimized build and deployment settings
- **🤖 AI-Friendly** - Structured codebase perfect for AI assistance

## 🚀 Quick Start

```bash
# Install dependencies
bun install

# Start development server
bun run dev

# Build for production
bun run build

# Start production server
bun start
```

Open [http://localhost:3000](http://localhost:3000) to see your application running.

## 🤖 Powered by Z.ai

This scaffold is optimized for use with [Z.ai](https://chat.z.ai) - your AI assistant for:

- **💻 Code Generation** - Generate components, pages, and features instantly
- **🎨 UI Development** - Create beautiful interfaces with AI assistance  
- **🔧 Bug Fixing** - Identify and resolve issues with intelligent suggestions
- **📝 Documentation** - Auto-generate comprehensive documentation
- **🚀 Optimization** - Performance improvements and best practices

Ready to build something amazing? Start chatting with Z.ai at [chat.z.ai](https://chat.z.ai) and experience the future of AI-powered development!

## 📁 Project Structure

```
src/
├── app/                 # Next.js App Router pages
│   ├── api/            # API routes
│   ├── orders/         # Orders and documents pages
│   ├── machines/       # Machine models and families pages
│   ├── customers/      # Customers management
│   ├── pdf-settings/   # PDF configuration and nameplate settings
│   └── dashboard/      # Main dashboard
├── components/          # Reusable React components
│   ├── ui/             # shadcn/ui components
│   ├── nameplate/      # Nameplate preview and settings
│   ├── pdf-settings/   # PDF configuration components
│   ├── machines/       # Machine-related components
│   └── orders/         # Order-related components
├── hooks/              # Custom React hooks
└── lib/                # Utility functions and configurations
    ├── nameplatePreviewUtils.ts  # Nameplate generation utilities
    └── translations.ts           # Multi-language translations
```

## 🎨 Application Features

### 📋 Invoice Management System
A comprehensive invoice and order management system with:

- **Order Management**: Create, track, and manage orders with full lifecycle support
- **Multiple Document Types**: Invoices, Proforma Invoices, Purchase Orders, Delivery Notes
- **Customer Management**: Complete customer database with contact information and business identifiers
- **Machine Catalog**: Organized by families with detailed specifications
- **PDF Generation**: Professional PDFs for all document types with customizable settings
- **Multi-language Support**: Full support for English, French, and Arabic with RTL layout
- **QR Code Verification**: Built-in QR code generation for document authenticity

### 🏷️ Machine Model Nameplate System
A dedicated nameplate generation system for manufactured machine models:

#### Features:
- **Preview & Print**: Real-time preview with zoom controls (50%-200%)
- **Multi-language Support**: Generate nameplates in EN, FR, or AR with proper RTL layout
- **Spec Selection**: Select up to 4 specifications to display on the nameplate
- **Serial Numbers**: Auto-generated serial numbers with SN-YYYY-XXXX format
- **Manufacturing Info**: Customizable manufacturing date and place
- **Company Branding**: Includes company logo, name, and contact information
- **"Made in Algeria"**: Configurable "Made in Algeria" label
- **Professional Design**: Industrial-grade 150mm x 100mm layout
- **PDF Export**: Download as PDF or print directly

#### Settings:
Comprehensive customization options organized in 8 tabs:
1. **Layout**: Text direction, padding, borders, colors
2. **Fonts**: Customizable font families, sizes, and weights for all text elements
3. **Header**: Logo scaling and positioning
4. **Specs**: Note about spec selection (done in preview)
5. **Manufacturing**: Manufacturing place and font settings
6. **Company Info**: Contact information inclusion toggles and font settings
7. **Made In Algeria**: Text customization and display toggle

#### Access:
- Navigate to **Settings → PDF Settings → Nameplate** tab
- Select a manufactured machine model for preview
- Configure settings and click "Preview Nameplate"
- In preview dialog, select specifications and customize
- Print or download as PDF

#### Technical Details:
- **Database**: 50+ nameplate-specific settings in PDFConfiguration model
- **API Endpoints**:
  - `GET /api/models/[id]/nameplate-info` - Fetch nameplate data for a model
  - `POST /api/models/[id]/nameplate-preview` - Generate nameplate preview HTML
- **Utilities**: `nameplatePreviewUtils.ts` with 8 core functions for data preparation and HTML generation
- **Support**: Only available for manufactured machine models (`isManufactured = true`)

## 🎨 Available Features & Components

This scaffold includes a comprehensive set of modern web development tools:

### 🧩 UI Components (shadcn/ui)
- **Layout**: Card, Separator, Aspect Ratio, Resizable Panels
- **Forms**: Input, Textarea, Select, Checkbox, Radio Group, Switch
- **Feedback**: Alert, Toast (Sonner), Progress, Skeleton
- **Navigation**: Breadcrumb, Menubar, Navigation Menu, Pagination
- **Overlay**: Dialog, Sheet, Popover, Tooltip, Hover Card
- **Data Display**: Badge, Avatar, Calendar

### 📊 Advanced Data Features
- **Tables**: Powerful data tables with sorting, filtering, pagination (TanStack Table)
- **Charts**: Beautiful visualizations with Recharts
- **Forms**: Type-safe forms with React Hook Form + Zod validation

### 🎨 Interactive Features
- **Animations**: Smooth micro-interactions with Framer Motion
- **Drag & Drop**: Modern drag-and-drop functionality with DND Kit
- **Theme Switching**: Built-in dark/light mode support

### 🔐 Backend Integration
- **Authentication**: Ready-to-use auth flows with NextAuth.js
- **Database**: Type-safe database operations with Prisma
- **API Client**: HTTP requests with Fetch + TanStack Query
- **State Management**: Simple and scalable with Zustand

### 🌍 Production Features
- **Internationalization**: Multi-language support with Next Intl
- **Image Optimization**: Automatic image processing with Sharp
- **Type Safety**: End-to-end TypeScript with Zod validation
- **Essential Hooks**: 100+ useful React hooks with ReactUse for common patterns

## 🤝 Get Started with Z.ai

1. **Clone this scaffold** to jumpstart your project
2. **Visit [chat.z.ai](https://chat.z.ai)** to access your AI coding assistant
3. **Start building** with intelligent code generation and assistance
4. **Deploy with confidence** using the production-ready setup

---

Built with ❤️ for the developer community. Supercharged by [Z.ai](https://chat.z.ai) 🚀
