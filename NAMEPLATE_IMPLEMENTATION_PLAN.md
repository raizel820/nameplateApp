# Machine Model Nameplate System - Comprehensive Implementation Plan

## Overview
Create a nameplate generation system for manufactured machine models, similar to the proforma invoice workflow. Nameplates will be generated as PDFs with customizable settings and multi-language support.

## Table of Contents
1. [Requirements Analysis](#requirements-analysis)
2. [Database Schema Analysis](#database-schema-analysis)
3. [Architecture Design](#architecture-design)
4. [Implementation Phases](#implementation-phases)
5. [API Endpoints](#api-endpoints)
6. [Frontend Components](#frontend-components)
7. [PDF Generation System](#pdf-generation-system)
8. [Integration Points](#integration-points)
9. [Testing Strategy](#testing-strategy)
10. [Deployment Checklist](#deployment-checklist)

---

## 1. Requirements Analysis

### 1.1 Core Requirements
- **Target**: Only for manufactured machine models (`isManufactured = true`)
- **Output**: PDF nameplate with customizable layout
- **Workflow**: Similar to proforma invoice workflow
- **Languages**: Support FR, EN, AR with RTL support for Arabic

### 1.2 Nameplate Content
1. **Header** (Top):
   - Company logo
   - Company name

2. **Machine Identification**:
   - Full machine name: `<Family Name> <Model Name>` (e.g., "Mazak Mazak-100")
   - Model code
   - Model serial number (generated from SerialNumberCounter)

3. **Specifications** (4 selected specs from linked model specs):
   - Use spec label translations (EN, FR, AR) from SpecDefinition
   - Display spec value from ModelSpec
   - Format: `<Label>: <Value> <Unit>`

4. **Manufacturing Info**:
   - Manufacturing date
   - Manufacturing place (configurable, default: "M'Sila, Algeria")
   - "Made in Algeria" text (translatable)

5. **Company Contact Info** (Bottom):
   - Address
   - Phone
   - Email
   - NIF, NIS, RCN, RIB (configurable)

### 1.3 User Requirements
- **Spec Selection**: Sidebar to select which 4 specs to display on nameplate
- **Settings**: Full customization similar to proforma invoice (fonts, colors, layout)
- **Preview**: Real-time preview with zoom and print functionality
- **Generation**: Generate nameplate from machine model or order item

---

## 2. Database Schema Analysis

### 2.1 Existing Relevant Models

#### MachineModel
```prisma
model MachineModel {
  id             String  @id @default(cuid())
  familyId       String
  name           String
  code           String  @unique
  description    String?
  basePrice      Float?
  currency       String  @default("EUR")
  isManufactured Boolean @default(true) // Only these get nameplates
  mechanicalSpecs Json?
  electricalSpecs Json?
  physicalSpecs   Json?

  // Relations
  family       MachineFamily @relation(...)
  modelSpecs   ModelSpec[]
  orderItems   OrderItem[]
}
```

#### ModelSpec
```prisma
model ModelSpec {
  id               String  @id @default(cuid())
  modelId          String
  specDefinitionId String
  value            String?
  sortOrder        Int     @default(0)

  // Relations
  model           MachineModel    @relation(...)
  specDefinition  SpecDefinition  @relation(...)
}
```

#### SpecDefinition
```prisma
model SpecDefinition {
  id          String  @id @default(cuid())
  code        String  @unique
  type        String  @default("text")
  unit        String?
  labelFr     String? // French label
  labelEn     String? // English label
  labelAr     String? // Arabic label
  category    String?
  // ... other fields

  modelSpecs ModelSpec[]
}
```

#### OrderItem
```prisma
model OrderItem {
  id             String  @id @default(cuid())
  orderId        String
  modelId        String?
  description    String
  quantity       Int     @default(1)
  serialNumbers  String? // JSON array of serial numbers
  snapshotModel  String? // JSON snapshot for historical accuracy

  model          MachineModel? @relation(...)
  order          Order       @relation(...)
}
```

#### SerialNumberCounter
```prisma
model SerialNumberCounter {
  id          String  @id @default(cuid())
  year        Int      @unique // 2026
  lastCounter Int      @default(0)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}
```

#### PDFConfiguration
```prisma
model PDFConfiguration {
  id String @id @default(cuid())

  // ... existing invoice/proforma settings

  // Nameplate settings (TO BE ADDED)
  useInNameplate              Boolean @default(true)
  nameplateLogoScaling        Float   @default(1.5)
  nameplateLogoOffsetX        Int     @default(0)
  nameplateLogoOffsetY        Int     @default(25)

  // Header settings
  nameplateCompanyNameFontFamily    PDFFontFamily @default(HELVETICA)
  nameplateCompanyNameFontSize      Int           @default(18)
  nameplateCompanyNameTextColor     String        @default("#000000")
  nameplateCompanyNameBold          Boolean       @default(true)

  // Machine name settings
  nameplateMachineNameFontFamily    PDFFontFamily @default(HELVETICA)
  nameplateMachineNameFontSize      Int           @default(16)
  nameplateMachineNameTextColor     String        @default("#000000")
  nameplateMachineNameBold          Boolean       @default(true)

  // Spec label settings
  nameplateSpecLabelFontFamily      PDFFontFamily @default(HELVETICA)
  nameplateSpecLabelFontSize        Int           @default(10)
  nameplateSpecLabelTextColor       String        @default("#666666")
  nameplateSpecLabelBold            Boolean       @default(true)

  // Spec value settings
  nameplateSpecValueFontFamily      PDFFontFamily @default(HELVETICA)
  nameplateSpecValueFontSize        Int           @default(10)
  nameplateSpecValueTextColor       String        @default("#000000")
  nameplateSpecValueBold            Boolean       @default(false)

  // Manufacturing info settings
  nameplateManufacturingInfoFontFamily  PDFFontFamily @default(HELVETICA)
  nameplateManufacturingInfoFontSize    Int           @default(10)
  nameplateManufacturingInfoTextColor   String        @default("#000000")

  // Company info settings
  nameplateCompanyInfoFontFamily      PDFFontFamily @default(HELVETICA)
  nameplateCompanyInfoFontSize        Int           @default(9)
  nameplateCompanyInfoTextColor       String        @default("#666666")

  // Layout settings
  nameplateDirection                  String  @default("LTR") // LTR or RTL
  nameplateLanguage                   String  @default("FR")  // FR, EN, AR
  nameplatePadding                    Int     @default(20)
  nameplateBorderWidth                Int     @default(2)
  nameplateBorderColor                String  @default("#000000")
  nameplateBackgroundColor            String  @default("#FFFFFF")

  // Selected specs (stored as JSON array of spec definition IDs)
  nameplateSelectedSpecIds            String  @default("[]") // JSON: ["id1", "id2", "id3", "id4"]

  // Manufacturing place (configurable)
  nameplateManufacturingPlace         String  @default("M'Sila, Algeria")

  // Which company fields to include
  nameplateIncludeAddress             Boolean @default(true)
  nameplateIncludePhone               Boolean @default(true)
  nameplateIncludeEmail               Boolean @default(true)
  nameplateIncludeNif                 Boolean @default(false)
  nameplateIncludeNis                 Boolean @default(false)
  nameplateIncludeRcn                 Boolean @default(false)
  nameplateIncludeRib                 Boolean @default(false)

  // "Made in Algeria" text settings
  nameplateIncludeMadeInAlgeria       Boolean @default(true)
  nameplateMadeInAlgeriaText          String  @default("Made in Algeria")
  nameplateMadeInAlgeriaFontFamily    PDFFontFamily @default(HELVETICA)
  nameplateMadeInAlgeriaFontSize      Int           @default(10)
  nameplateMadeInAlgeriaTextColor     String        @default("#000000")
  nameplateMadeInAlgeriaBold          Boolean       @default(true)
}
```

### 2.2 Schema Modifications Needed

#### Add to PDFConfiguration model
```prisma
// Nameplate settings section (after delivery note settings)
// Add all nameplate-specific fields as shown above
```

**Note**: No new tables needed - we can leverage existing structure.

---

## 3. Architecture Design

### 3.1 System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Frontend Layer                          │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌────────────────┐    ┌────────────────┐                    │
│  │ Model Details  │    │ Order Details  │                    │
│  │     Page       │    │     Page       │                    │
│  │                │    │                │                    │
│  │ - Generate     │    │ - Generate     │                    │
│  │   Nameplate    │    │   Nameplate    │                    │
│  │   Button       │    │   Button       │                    │
│  └────────┬───────┘    └────────┬───────┘                    │
│           │                      │                            │
│           └──────────┬───────────┘                            │
│                      ▼                                        │
│        ┌─────────────────────────────┐                        │
│        │ NameplatePreviewDialog      │                        │
│        │                             │                        │
│        │ - Preview Area              │                        │
│        │ - Settings Sidebar          │                        │
│        │ - Spec Selection (max 4)    │                        │
│        │ - Zoom Controls             │                        │
│        │ - Print/Download Button     │                        │
│        └──────────────┬──────────────┘                        │
│                       │                                       │
│                       ▼                                       │
└───────────────────────┼───────────────────────────────────────┘
                        │ API Calls
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                       API Layer                              │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  GET  /api/models/[id]/nameplate-info                        │
│  GET  /api/order-items/[id]/nameplate-info                   │
│  POST /api/models/[id]/nameplate-preview                      │
│  POST /api/order-items/[id]/nameplate-preview                 │
│                                                               │
└───────────────────────┬───────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                     Business Layer                           │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌────────────────────────────────┐                          │
│  │ nameplatePreviewUtils.ts       │                          │
│  │                                │                          │
│  │ - generatePreviewHTML()        │                          │
│  │ - getQrCodeDataUrls()          │                          │
│  │ - prepareNameplateData()       │                          │
│  │ - generatePDFFromHTML()        │                          │
│  └────────────────────────────────┘                          │
│                                                               │
└───────────────────────┬───────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                    Data Layer                                 │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  - Prisma Client (db)                                        │
│  - MachineModel, ModelSpec, SpecDefinition                   │
│  - Company, CompanyProfile, CompanyLogo                       │
│  - PDFConfiguration                                          │
│  - SerialNumberCounter                                       │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

### 3.2 Data Flow

```
User clicks "Generate Nameplate"
        │
        ▼
Fetch Machine Model Data
        │
        ├─> Machine Model (name, code, family, isManufactured)
        ├─> Model Specs (with SpecDefinition translations)
        ├─> Company Data (name, logo, contact info)
        └─> PDF Configuration (nameplate settings)
        │
        ▼
Prepare Nameplate Data
        │
        ├─> Select 4 specs from configured IDs
        ├─> Generate serial number (if not provided)
        ├─> Get manufacturing date (current or from order)
        └─> Load company logo as base64
        │
        ▼
Generate HTML Preview
        │
        ├─> Apply fonts, colors from PDF config
        ├─> Apply translations (FR/EN/AR)
        ├─> Layout with logo, name, specs, contact info
        └─> Include "Made in Algeria"
        │
        ▼
Display in NameplatePreviewDialog
        │
        ├─> User can adjust settings in sidebar
        ├─> User can change spec selection
        └─> Real-time preview updates
        │
        ▼
User clicks "Download/Print"
        │
        ▼
Generate PDF
        │
        ├─> html2canvas captures HTML
        ├─> jspdf creates PDF
        └─> Download/Print PDF
```

---

## 4. Implementation Phases

### Phase 1: Database Schema Update (Priority: HIGH)
**Tasks**:
1. Add nameplate fields to PDFConfiguration model
2. Run `bun run db:push` to update database
3. Verify schema update with Prisma Studio or query

**Files**:
- `prisma/schema.prisma`

**Estimated Time**: 30 minutes

---

### Phase 2: PDF Settings Integration (Priority: HIGH)
**Tasks**:
1. Create NameplateSettingsSection component
2. Add "Nameplate" tab to PDF Settings page
3. Implement all settings UI (fonts, colors, layout, spec selection)
4. Connect to PDF Configuration API

**Files**:
- `src/components/pdf-settings/NameplateSettingsSection.tsx` (NEW)
- `src/app/pdf-settings/page.tsx` (MODIFY)
- `src/app/api/pdf-configuration/route.ts` (MODIFY)

**Estimated Time**: 2 hours

---

### Phase 3: Preview Utilities (Priority: HIGH)
**Tasks**:
1. Create nameplatePreviewUtils.ts
2. Implement prepareNameplateData() function
3. Implement generatePreviewHTML() function
4. Implement spec selection logic (max 4 specs)
5. Implement translation support (EN/FR/AR)
6. Implement QR code generation (optional, for verification)

**Files**:
- `src/lib/nameplatePreviewUtils.ts` (NEW)
- `src/lib/qrCodeUtils.ts` (REUSE)
- `src/lib/hashedTokenUtil.ts` (REUSE, if using verification)

**Estimated Time**: 3 hours

---

### Phase 4: Preview Dialog Component (Priority: HIGH)
**Tasks**:
1. Create NameplatePreviewDialog component
2. Implement preview area with HTML rendering
3. Implement settings sidebar
4. Implement spec selection UI (checkboxes, max 4)
5. Implement zoom controls
6. Implement print/download functionality
7. Handle loading states and errors

**Files**:
- `src/components/nameplate/NameplatePreviewDialog.tsx` (NEW)

**Estimated Time**: 3 hours

---

### Phase 5: API Endpoints (Priority: HIGH)
**Tasks**:
1. Create `/api/models/[id]/nameplate-info` endpoint
2. Create `/api/models/[id]/nameplate-preview` endpoint
3. Create `/api/order-items/[id]/nameplate-info` endpoint
4. Create `/api/order-items/[id]/nameplate-preview` endpoint
5. Implement serial number generation if not provided
6. Handle snapshots for order items

**Files**:
- `src/app/api/models/[id]/nameplate-info/route.ts` (NEW)
- `src/app/api/models/[id]/nameplate-preview/route.ts` (NEW)
- `src/app/api/order-items/[id]/nameplate-info/route.ts` (NEW)
- `src/app/api/order-items/[id]/nameplate-preview/route.ts` (NEW)

**Estimated Time**: 2 hours

---

### Phase 6: Machine Models Page Integration (Priority: MEDIUM)
**Tasks**:
1. Add "Generate Nameplate" button to model actions
2. Check if model is manufactured before showing button
3. Open NameplatePreviewDialog on button click
4. Pass model data to preview dialog

**Files**:
- `src/app/machines/page.tsx` (MODIFY)

**Estimated Time**: 1 hour

---

### Phase 7: Order Details Integration (Priority: MEDIUM)
**Tasks**:
1. Add "Generate Nameplate" button to each order item
2. Check if item has manufactured model
3. Open NameplatePreviewDialog with order item data
4. Use serial number from order item if available

**Files**:
- `src/app/orders/[id]/page.tsx` (MODIFY)

**Estimated Time**: 2 hours

---

### Phase 8: Translations (Priority: LOW)
**Tasks**:
1. Add nameplate-related translations to translations.ts
2. Add "Made in Algeria" translations (FR: "Fabriqué en Algérie", AR: "صنع في الجزائر")
3. Add spec-related translations

**Files**:
- `src/lib/translations.ts` (MODIFY)

**Estimated Time**: 30 minutes

---

### Phase 9: Testing & Refinement (Priority: MEDIUM)
**Tasks**:
1. Test nameplate generation for manufactured models
2. Test spec selection (max 4)
3. Test language switching (FR/EN/AR)
4. Test PDF generation and download
5. Test from machine models page
6. Test from order details page
7. Test with different PDF settings
8. Test RTL layout for Arabic
9. Fix any bugs or issues

**Estimated Time**: 2 hours

---

### Phase 10: Documentation (Priority: LOW)
**Tasks**:
1. Document nameplate workflow
2. Update README with nameplate feature
3. Create user guide for nameplate settings

**Files**:
- `README.md` (MODIFY)
- `NAMEPLATE_USER_GUIDE.md` (NEW)

**Estimated Time**: 1 hour

---

## 5. API Endpoints

### 5.1 Nameplate Info Endpoints

#### GET /api/models/[id]/nameplate-info
Returns all data needed to generate a nameplate for a machine model.

**Response**:
```json
{
  "success": true,
  "model": {
    "id": "string",
    "name": "Mazak-100",
    "code": "MZ100",
    "family": {
      "name": "Mazak",
      "code": "MZ"
    },
    "isManufactured": true,
    "specs": [
      {
        "id": "string",
        "specDefinitionId": "string",
        "specDefinition": {
          "id": "string",
          "code": "RPM",
          "unit": "rpm",
          "labelEn": "Rotational Speed",
          "labelFr": "Vitesse de rotation",
          "labelAr": "سرعة الدوران",
          "category": "mechanical"
        },
        "value": "1500",
        "sortOrder": 0
      }
    ]
  },
  "company": {
    "id": "string",
    "name": "EURL LA SOURCE",
    "address": "123 Rue Example",
    "phoneNumbers": ["+213 XXX XXX XXX"],
    "emails": ["contact@example.com"],
    "nif": "123456789012345",
    "nis": "000000000000000",
    "rcn": "16/00-XXXXXXX",
    "rib": "XXXXXXXXXXXXXXXXXXXXXXXXXXXX",
    "logo": {
      "filename": "logo.png",
      "isActive": true
    }
  },
  "pdfConfig": {
    // All nameplate settings from PDFConfiguration
  },
  "serialNumber": "SN-2026-0001", // Generated if not exists
  "manufacturingDate": "2026-03-05"
}
```

---

#### GET /api/order-items/[id]/nameplate-info
Returns nameplate data for an order item (uses snapshot if available).

**Response**: Same as model endpoint, but uses snapshot data for historical accuracy.

---

### 5.2 Nameplate Preview Endpoints

#### POST /api/models/[id]/nameplate-preview
Generates nameplate HTML with provided settings.

**Request Body**:
```json
{
  "selectedSpecIds": ["id1", "id2", "id3", "id4"],
  "serialNumber": "SN-2026-0001",
  "manufacturingDate": "2026-03-05",
  "manufacturingPlace": "M'Sila, Algeria"
}
```

**Response**:
```json
{
  "success": true,
  "html": "<html>...</html>",
  "qrCodeUrl": "data:image/png;base64,..."
}
```

---

#### POST /api/order-items/[id]/nameplate-preview
Same as model preview but for order items.

---

## 6. Frontend Components

### 6.1 NameplatePreviewDialog

**Location**: `src/components/nameplate/NameplatePreviewDialog.tsx`

**Props**:
```typescript
interface NameplatePreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  modelId?: string;
  orderItemId?: string;
  serialNumber?: string;
  manufacturingDate?: string;
}
```

**Features**:
1. Preview area showing rendered nameplate HTML
2. Settings sidebar (collapsible):
   - Spec selection (checkboxes, max 4)
   - Serial number input (auto-generated by default)
   - Manufacturing date picker
   - Manufacturing place input
   - Language selector (FR/EN/AR)
3. Zoom controls (50%, 75%, 100%, 125%, 150%, 200%)
4. Print button
5. Download PDF button
6. Save settings button

**State Management**:
```typescript
const [previewData, setPreviewData] = useState<NameplatePreviewData | null>(null);
const [selectedSpecIds, setSelectedSpecIds] = useState<string[]>([]);
const [serialNumber, setSerialNumber] = useState<string>("");
const [manufacturingDate, setManufacturingDate] = useState<string>(getTodayDate());
const [loading, setLoading] = useState(false);
const [zoom, setZoom] = useState(100);
const [showSettings, setShowSettings] = useState(true);
```

---

### 6.2 NameplateSettingsSection

**Location**: `src/components/pdf-settings/NameplateSettingsSection.tsx`

**Features**:
1. **Header Settings**:
   - Company name font (family, size, color, bold)
   - Logo scaling and offset

2. **Machine Name Settings**:
   - Font (family, size, color, bold)

3. **Spec Settings**:
   - Label font (family, size, color, bold)
   - Value font (family, size, color, bold)
   - Spec selection preview

4. **Manufacturing Info Settings**:
   - Font (family, size, color)
   - Manufacturing place input
   - "Made in Algeria" text settings

5. **Company Info Settings**:
   - Font (family, size, color)
   - Checkboxes for which fields to include

6. **Layout Settings**:
   - Direction (LTR/RTL)
   - Language (FR/EN/AR)
   - Padding
   - Border (width, color)
   - Background color

7. **Live Preview**:
   - Real-time preview of nameplate
   - Test button to generate sample nameplate

---

## 7. PDF Generation System

### 7.1 nameplatePreviewUtils.ts

**Location**: `src/lib/nameplatePreviewUtils.ts`

**Key Functions**:

#### prepareNameplateData()
Gathers and prepares all data needed for nameplate generation.

```typescript
export async function prepareNameplateData(
  modelId: string,
  options: {
    selectedSpecIds?: string[];
    serialNumber?: string;
    manufacturingDate?: string;
    manufacturingPlace?: string;
  } = {}
): Promise<NameplatePreviewData | null>
```

**Returns**:
```typescript
interface NameplatePreviewData {
  model: {
    id: string;
    fullName: string; // "Family Name Model Name"
    code: string;
    isManufactured: boolean;
  };
  selectedSpecs: Array<{
    label: { en: string; fr: string; ar: string };
    value: string;
    unit: string | null;
  }>;
  serialNumber: string;
  manufacturingDate: string;
  manufacturingPlace: string;
  madeInAlgeriaText: string;
  company: CompanyInfo;
  logoBase64: string;
  config: NameplateConfig;
  language: 'FR' | 'EN' | 'AR';
}
```

---

#### generatePreviewHTML()
Generates HTML for nameplate preview.

```typescript
export function generatePreviewHTML(data: NameplatePreviewData): string
```

**HTML Structure**:
```html
<div class="nameplate-container" dir="LTR/RTL">
  <!-- Header -->
  <div class="nameplate-header">
    <img src="logoBase64" class="company-logo" />
    <h1 class="company-name">Company Name</h1>
  </div>

  <!-- Machine Name -->
  <div class="machine-name">
    Mazak Mazak-100
  </div>

  <!-- Specifications -->
  <div class="specs-container">
    <div class="spec-row">
      <span class="spec-label">Rotational Speed:</span>
      <span class="spec-value">1500 rpm</span>
    </div>
    <!-- 4 specs max -->
  </div>

  <!-- Manufacturing Info -->
  <div class="manufacturing-info">
    <div>Serial: SN-2026-0001</div>
    <div>Date: 05/03/2026</div>
    <div>M'Sila, Algeria</div>
    <div class="made-in-algeria">Made in Algeria</div>
  </div>

  <!-- Company Contact -->
  <div class="company-contact">
    <div>Address: 123 Rue Example</div>
    <div>Phone: +213 XXX XXX XXX</div>
    <div>Email: contact@example.com</div>
  </div>
</div>
```

---

#### selectSpecsForNameplate()
Selects up to 4 specs from model specs based on configured IDs or defaults.

```typescript
export function selectSpecsForNameplate(
  modelSpecs: ModelSpec[],
  selectedSpecIds: string[] | undefined,
  maxSpecs: number = 4
): ModelSpec[]
```

**Logic**:
1. If selectedSpecIds provided, use those specs
2. If fewer than maxSpecs, fill from remaining specs by sortOrder
3. If no selectedSpecIds, use first maxSpecs by sortOrder

---

#### getQrCodeDataUrls()
Generates QR code for nameplate verification (optional).

```typescript
export async function getQrCodeDataUrls(
  data: NameplatePreviewData
): Promise<{ qrUrl: string; placeholderQrUrl: string }>
```

---

### 7.2 CSS Styling

The nameplate will have:
- Fixed dimensions (configurable, default: 150mm x 100mm)
- Professional industrial look
- High contrast for readability
- Clean typography
- Proper spacing and alignment
- Border with configurable color and width

---

## 8. Integration Points

### 8.1 Machine Models Page

**Location**: `src/app/machines/page.tsx`

**Integration**:
```typescript
// In model actions
<Button
  variant="outline"
  size="sm"
  onClick={() => handleGenerateNameplate(model)}
  disabled={!model.isManufactured}
>
  <FileText className="h-4 w-4 mr-2" />
  Nameplate
</Button>

// Handler
const handleGenerateNameplate = (model: MachineModel) => {
  if (!model.isManufactured) {
    toast({
      title: "Not Available",
      description: "Nameplates are only available for manufactured models",
      variant: "destructive"
    });
    return;
  }

  setSelectedModelForNameplate(model);
  setNameplateDialogOpen(true);
};
```

---

### 8.2 Order Details Page

**Location**: `src/app/orders/[id]/page.tsx`

**Integration**:
```typescript
// In order item actions
{item.model?.isManufactured && (
  <Button
    variant="ghost"
    size="icon"
    onClick={() => handleGenerateNameplate(item)}
  >
    <FileText className="h-4 w-4" />
  </Button>
)}

// Handler
const handleGenerateNameplate = (item: OrderItem) => {
  if (!item.model?.isManufactured) return;

  setSelectedOrderItemForNameplate(item);
  setNameplateDialogOpen(true);
};
```

---

### 8.3 PDF Settings Page

**Location**: `src/app/pdf-settings/page.tsx`

**Integration**:
```typescript
import NameplateSettingsSection from "@/components/pdf-settings/NameplateSettingsSection";

// In TabsContent
<TabsContent value="nameplate">
  <NameplateSettingsSection />
</TabsContent>
```

---

## 9. Testing Strategy

### 9.1 Unit Testing

**nameplatePreviewUtils.ts**:
- Test prepareNameplateData with various inputs
- Test selectSpecsForNameplate with different scenarios
- Test HTML generation with different languages
- Test RTL layout for Arabic

**API Endpoints**:
- Test nameplate-info endpoint with valid/invalid model IDs
- Test nameplate-info endpoint with non-manufactured models
- Test nameplate-preview endpoint with various settings

---

### 9.2 Integration Testing

**Nameplate Generation Flow**:
1. Create manufactured model with specs
2. Configure nameplate settings
3. Generate nameplate from models page
4. Verify spec selection (max 4)
5. Verify language translations
6. Verify PDF generation and download

**Order Item Integration**:
1. Create order with manufactured model
2. Generate nameplate from order item
3. Verify serial number from order item
4. Verify historical accuracy with snapshots

---

### 9.3 Edge Cases

- Non-manufactured model should not show nameplate button
- Model with no specs should still generate nameplate
- Model with more than 4 specs should use configured selection
- Empty company logo should handle gracefully
- Missing translations should fallback to English
- RTL layout should handle mixed content correctly

---

### 9.4 Performance Testing

- Test with models having 10+ specs
- Test PDF generation time
- Test preview rendering speed
- Test concurrent nameplate generation

---

## 10. Deployment Checklist

### Pre-Deployment

- [ ] All database schema changes pushed
- [ ] All API endpoints tested
- [ ] All components lint-free
- [ ] Translations added for all languages
- [ ] Default settings configured
- [ ] Sample nameplate generated successfully

### Deployment Steps

1. **Database Migration**:
   ```bash
   bun run db:push
   ```

2. **Code Deployment**:
   - Commit all changes
   - Deploy to production

3. **Verification**:
   - Access PDF Settings page
   - Verify "Nameplate" tab exists
   - Configure nameplate settings
   - Generate test nameplate
   - Verify PDF download works

### Post-Deployment

- [ ] Monitor error logs
- [ ] Test nameplate generation in production
- [ ] Gather user feedback
- [ ] Document any issues

---

## Summary

This comprehensive implementation plan covers all aspects of the machine model nameplate system:

✅ **Database**: Leverages existing schema with minimal additions
✅ **API**: RESTful endpoints following existing patterns
✅ **Frontend**: Reusable components with shadcn/ui
✅ **PDF Generation**: Similar to proforma invoice workflow
✅ **Multi-language**: Full support for FR, EN, AR
✅ **Customization**: Comprehensive settings via PDF configuration
✅ **Integration**: Seamlessly integrates with existing workflows
✅ **Testing**: Thorough testing strategy
✅ **Documentation**: Complete deployment guide

**Total Estimated Time**: ~15 hours

**Priority Order**:
1. Phase 1: Database Schema (30 min)
2. Phase 3: Preview Utilities (3 hours)
3. Phase 4: Preview Dialog (3 hours)
4. Phase 5: API Endpoints (2 hours)
5. Phase 2: PDF Settings (2 hours)
6. Phase 6: Models Page Integration (1 hour)
7. Phase 7: Order Details Integration (2 hours)
8. Phase 8: Translations (30 min)
9. Phase 9: Testing (2 hours)
10. Phase 10: Documentation (1 hour)

---

## Next Steps

1. **Review and Approve**: Review this plan and approve implementation
2. **Start Phase 1**: Update database schema
3. **Iterative Development**: Complete phases in priority order
4. **Continuous Testing**: Test each phase before moving to next
5. **Final Review**: Comprehensive testing before deployment

---

**Document Version**: 1.0
**Last Updated**: 2025-03-05
**Author**: Z.ai Code
