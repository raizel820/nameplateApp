import { convertPrice, formatPrice } from "@/lib/currencyUtils";
import { currencyToWords, formatTimePeriod } from "@/lib/numberToWords";
import { 
  type QRCodeConfig, 
  type QRCodeData, 
  type CompanyInfo, 
  type CustomerInfo, 
  type FileInfo, 
  type ItemData,
  generateQRCodeData, 
  generateQRCodeDataURL 
} from "@/lib/qrCodeUtils";
import type { ExchangeRate } from "@/lib/currencyUtils";

// --- Interfaces ---
export interface Company {
  id: string;
  name: string;
  phoneNumbers?: string[];
  faxNumbers?: string[];
  emails?: string[];
  address?: string;
  nif?: string;
  nis?: string;
  rib?: string;
  rcn?: string;
  bankName?: string;
  fundCapital?: number;
  activityDescriptionAr?: string;
  activityDescriptionFr?: string;
  activeLogoId?: string;
  city?: string;
  currency?: string;
  logos?: Array<{
    id: string;
    filename: string;
    originalName: string;
    fileType: string;
    fileSize: number;
    isActive: boolean;
    createdAt: string;
    url: string;
  }>;
}

export interface Customer {
  id: string;
  fullName: string;
  shortName?: string;
  address?: string;
  city?: string;
  phone?: string;
  email?: string;
  nif?: string;
  nis?: string;
  rcn?: string;
  rib?: string;
}

export interface CompanyProfile {
  id: string;
  profileNumber: number;
  profileName: string;
  nif?: string;
  nis?: string;
  rcn?: string;
  rib?: string;
  bankName?: string;
  fundCapital?: number;
  isActive: boolean;
}

export interface SpecDefinition {
  id: string;
  code: string;
  type: string;
  unit?: string;
  labelFr?: string;
  labelEn?: string;
  labelAr?: string;
  descriptionFr?: string;
  descriptionEn?: string;
  descriptionAr?: string;
  category?: string;
}

export interface ModelSpec {
  id: string;
  modelId: string;
  specDefinitionId: string;
  value?: string;
  sortOrder: number;
  specDefinition?: SpecDefinition;
}

export interface MachineModel {
  id: string;
  name: string;
  code?: string;
  description?: string;
  basePrice?: number;
  currency?: string;
  isManufactured?: boolean;
  family?: {
    id: string;
    name: string;
    description?: string;
  };
  modelSpecs?: ModelSpec[];
  // JSON spec fields
  mechanicalSpecs?: Record<string, any> | null;
  electricalSpecs?: Record<string, any> | null;
  physicalSpecs?: Record<string, any> | null;
}

export interface PDFConfiguration {
  id: string;
  descriptionLanguage: "FRENCH" | "ENGLISH";
  includeTelephone: boolean;
  includeFax: boolean;
  includeAddress: boolean;
  includeEmail: boolean;
  includeRcn: boolean;
  includeNif: boolean;
  includeNis: boolean;
  includeRib: boolean;
  includeBankName: boolean;
  includeCapitalSocial: boolean;
  includeArabicDescription: boolean;
  includeFrenchDescription: boolean;
  headerLineSpacing: number;
  companyNameFontFamily: "HELVETICA" | "TIMES_ROMAN" | "COURIER" | "ARIAL";
  companyNameFontSize: number;
  companyNameTextColor: string;
  companyNameLineSpacing: number;
  descriptionFontFamily: "HELVETICA" | "TIMES_ROMAN" | "COURIER" | "ARIAL";
  descriptionFontSize: number;
  descriptionTextColor: string;
  descriptionLineSpacing: number;
  logoScaling: number;
  logoOffsetX: number;
  logoOffsetY: number;
  labelFontFamily: "HELVETICA" | "TIMES_ROMAN" | "COURIER" | "ARIAL";
  labelFontSize: number;
  labelTextColor: string;
  labelLineSpacing: number;
  dataFontFamily: "HELVETICA" | "TIMES_ROMAN" | "COURIER" | "ARIAL";
  dataFontSize: number;
  dataTextColor: string;
  dataLineSpacing: number;
  leftPartDirection: "LTR" | "RTL";
  rightPartDirection: "LTR" | "RTL";
  // Technical File specific settings
  technicalFileProductionLineName?: string;
  technicalFileProductionLineDescription?: string;
  technicalFileNotes?: string;
  technicalFileIncludeProductionLine?: boolean;
  [key: string]: any;
}

// --- Helper Functions ---

export const getTodayDate = (): string => {
  const today = new Date();
  const day = String(today.getDate()).padStart(2, '0');
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const year = today.getFullYear();
  return `${day}/${month}/${year}`;
};

export const getCurrentYear = (): number => {
  return new Date().getFullYear();
};

export const getTechnicalFileNumber = (): string => {
  return "1";
};

export const arrayBufferToBase64 = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunkSize)));
  }
  return btoa(binary);
};

// --- QR Code Logic ---

export const getQrCodeDataUrls = async (
  config: PDFConfiguration,
  company: Company,
  customers: Customer[],
  machineModels: MachineModel[],
  testVerificationToken: string,
  qrCodeSettings: QRCodeConfig,
  orderId?: string,
  activityProfile?: CompanyProfile
): Promise<{ qrUrl: string, placeholderQrUrl: string } | null> => {
  if (!config || !company || !customers.length) return null;

  try {
    const companyInfo: CompanyInfo = {
      name: company.name,
      phoneNumbers: company.phoneNumbers || [],
      faxNumbers: company.faxNumbers || [],
      emails: company.emails || [],
      nif: activityProfile?.nif ?? company.nif,
      nis: activityProfile?.nis ?? company.nis,
      rcn: activityProfile?.rcn ?? company.rcn,
      rib: activityProfile?.rib ?? company.rib,
      bankName: activityProfile?.bankName ?? company.bankName,
      address: company.address,
    };

    const customer = customers[0];
    const customerInfo: CustomerInfo = {
      name: customer.fullName,
      email: customer.email,
      phone: customer.phone,
      address: customer.address,
      nif: customer.nif,
      nis: customer.nis,
      rcn: customer.rcn,
    };

    const fileIdentifier = orderId ? `TF-${orderId}` : `TF-${Date.now()}`;
    
    const fileInfo: FileInfo = {
      type: "TechnicalFile",
      number: fileIdentifier,
      date: new Date().toISOString().split('T')[0],
      location: company.city || "",
      totalAmount: 0,
      currency: company.currency || "DZD",
    };

    const itemsData: ItemData[] = machineModels.slice(0, 3).map((model) => ({
      name: model.name || "Item",
      quantity: 1,
      unitPrice: model.basePrice || 0,
      totalPrice: model.basePrice || 0,
    }));

    const qrCodeData: QRCodeData = {
      company: companyInfo,
      customer: customerInfo,
      file: fileInfo,
      items: itemsData,
      verificationToken: testVerificationToken || "",
    };

    const qrUrl = await generateQRCodeDataURL(qrCodeData, qrCodeSettings);
    const placeholderQrUrl = await generateQRCodeDataURL(qrCodeData, {
      ...qrCodeSettings,
      size: config.technicalFileQrCodeSize || 50,
      errorCorrectionLevel: qrCodeSettings.errorCorrectionLevel,
    });

    return { qrUrl, placeholderQrUrl };
  } catch (error) {
    console.error('Error generating QR code preview:', error);
    return null;
  }
};

// --- HTML Generation ---

interface GeneratePreviewParams {
  config: PDFConfiguration;
  company: Company;
  customers: Customer[];
  machineModels: MachineModel[];
  selectedLanguage: string;
  selectedCurrency: string;
  exchangeRates: ExchangeRate[];
  logoBase64: string;
  qrCodeImageUrl: string;
  technicalFileTranslations: any;
  labelsFr: any;
  labelsAr: any;
  activityProfile?: CompanyProfile;
}

// Helper to get spec label based on language
const getSpecLabel = (specDef: SpecDefinition, lang: string): string => {
  if (lang === 'AR') return specDef.labelAr || specDef.labelFr || specDef.labelEn || specDef.code;
  if (lang === 'EN') return specDef.labelEn || specDef.labelFr || specDef.labelAr || specDef.code;
  return specDef.labelFr || specDef.labelEn || specDef.labelAr || specDef.code;
};

// Helper to group specs by category
const groupSpecsByCategory = (specs: ModelSpec[]): Record<string, ModelSpec[]> => {
  const grouped: Record<string, ModelSpec[]> = {};
  specs.forEach(spec => {
    const category = spec.specDefinition?.category || 'general';
    if (!grouped[category]) grouped[category] = [];
    grouped[category].push(spec);
  });
  return grouped;
};

export const generatePreviewHTML = ({
  config,
  company,
  customers,
  machineModels,
  selectedLanguage,
  selectedCurrency,
  exchangeRates,
  logoBase64,
  qrCodeImageUrl,
  technicalFileTranslations,
  labelsFr,
  labelsAr,
  activityProfile
}: GeneratePreviewParams): string => {
  if (!config || !company) return "";

  const fontFamilyMap: Record<string, string> = {
    HELVETICA: "Helvetica, Arial, sans-serif",
    TIMES_ROMAN: "Times New Roman, serif",
    COURIER: "Courier, monospace",
    ARIAL: "Arial, sans-serif",
  };

  const activeLogo = company.logos?.find(logo => logo.isActive || logo.id === company.activeLogoId);
  const logoUrl = logoBase64 || activeLogo?.url || null; 
  const logoMaxWidth = Math.round(150 * config.logoScaling);
  const logoMaxHeight = Math.round(100 * config.logoScaling);

  const profileNif = activityProfile?.nif ?? company.nif;
  const profileNis = activityProfile?.nis ?? company.nis;
  const profileRcn = activityProfile?.rcn ?? company.rcn;
  const profileRib = activityProfile?.rib ?? company.rib;
  const profileBankName = activityProfile?.bankName ?? company.bankName;
  const profileFundCapital = activityProfile?.fundCapital ?? company.fundCapital;

  const activityDescriptionAr = config.includeArabicDescription === true ? (company.activityDescriptionAr || "") : "";
  const activityDescriptionFrOrEn = config.includeFrenchDescription === true ? (company.activityDescriptionFr || "") : "";

  const tInv = technicalFileTranslations[selectedLanguage as keyof typeof technicalFileTranslations];

  const companyNameFontFamily = fontFamilyMap[config.companyNameFontFamily] || "Arial, sans-serif";
  const descriptionFontFamily = fontFamilyMap[config.descriptionFontFamily] || "Arial, sans-serif";
  const labelFontFamily = fontFamilyMap[config.labelFontFamily] || "Arial, sans-serif";
  const dataFontFamily = fontFamilyMap[config.dataFontFamily] || "Arial, sans-serif";
  const titleFontFamily = fontFamilyMap[config.technicalFileTitleFontFamily || "HELVETICA"];
  const clientLabelFontFamily = fontFamilyMap[config.technicalFileClientLabelFontFamily || "HELVETICA"];
  const clientValueFontFamily = fontFamilyMap[config.technicalFileClientValueFontFamily || "HELVETICA"];
  const dateFontFamily = fontFamilyMap[config.technicalFileDateFontFamily || "HELVETICA"];
  const pageNumberFontFamily = fontFamilyMap[config.technicalFilePageNumberFontFamily || "HELVETICA"];

  const lastCustomer = customers[0];
  const todayDate = getTodayDate();

  // Get production line settings
  const productionLineName = config.technicalFileProductionLineName || "";
  const productionLineDescription = config.technicalFileProductionLineDescription || "";
  const notes = config.technicalFileNotes || "";
  const includeProductionLine = config.technicalFileIncludeProductionLine !== false && productionLineName;

  const generateHeaderHTML = () => `
  <div class="top-section">
    <div class="company-name">${company.name || "COMPANY NAME"}</div>
    ${activityDescriptionAr ? `<div class="activity-ar">${activityDescriptionAr}</div>` : ""}
    ${activityDescriptionFrOrEn ? `<div class="activity-fr-en">${activityDescriptionFrOrEn}</div>` : ""}
  </div>

  <div class="middle-section">
    <div class="left-column">
      ${config.includeTelephone ? `<div class="field-label"><span class="field-label">${labelsFr.telephone}:</span> <span class="field-data">${company.phoneNumbers?.join(", ") || ""}</span></div>` : ""}
      ${config.includeFax ? `<div class="field-label"><span class="field-label">${labelsFr.fax}:</span> <span class="field-data">${company.faxNumbers?.join(", ") || ""}</span></div>` : ""}
      ${config.includeAddress ? `<div class="field-label"><span class="field-label">${labelsFr.address}:</span> <span class="field-data">${company.address || ""}</span></div>` : ""}
      ${config.includeEmail ? `<div class="field-label"><span class="field-label">${labelsFr.email}:</span> <span class="field-data">${company.emails?.join(", ") || ""}</span></div>` : ""}
      ${config.includeRcn ? `<div class="field-label"><span class="field-label">${labelsFr.rcn}:</span> <span class="field-data">${profileRcn || ""}</span></div>` : ""}
      ${config.includeNif ? `<div class="field-label"><span class="field-label">${labelsFr.nif}:</span> <span class="field-data">${profileNif || ""}</span></div>` : ""}
      ${config.includeNis ? `<div class="field-label"><span class="field-label">${labelsFr.nis}:</span> <span class="field-data">${profileNis || ""}</span></div>` : ""}
      ${config.includeRib ? `<div class="field-label"><span class="field-label">${labelsFr.rib}:</span> <span class="field-data">${profileRib || ""}</span></div>` : ""}
      ${config.includeBankName ? `<div class="field-label"><span class="field-label">${labelsFr.bankName}:</span> <span class="field-data">${profileBankName || ""}</span></div>` : ""}
      ${config.includeCapitalSocial ? `<div class="field-label"><span class="field-label">${labelsFr.capitalSocial}:</span> <span class="field-data">${profileFundCapital ? String(profileFundCapital) : ""}</span></div>` : ""}
    </div>

    <div class="center-column">
      ${logoUrl ? `<img src="${logoUrl}" style="max-width: ${logoMaxWidth}px; max-height: ${logoMaxHeight}px; transform: translate(${config.logoOffsetX}px, ${config.logoOffsetY}px);" alt="Logo" />` : `<div class="logo-placeholder">Logo</div>`}
    </div>

    <div class="right-column">
      ${config.includeTelephone ? `<div class="field-label"><span class="field-label">${labelsAr.telephone}:</span> <span class="field-data">${company.phoneNumbers?.join(", ") || ""}</span></div>` : ""}
      ${config.includeFax ? `<div class="field-label"><span class="field-label">${labelsAr.fax}:</span> <span class="field-data">${company.faxNumbers?.join(", ") || ""}</span></div>` : ""}
      ${config.includeAddress ? `<div class="field-label"><span class="field-label">${labelsAr.address}:</span> <span class="field-data">${company.address || ""}</span></div>` : ""}
      ${config.includeEmail ? `<div class="field-label"><span class="field-label">${labelsAr.email}:</span> <span class="field-data">${company.emails?.join(", ") || ""}</span></div>` : ""}
      ${config.includeRcn ? `<div class="field-label"><span class="field-label">${labelsAr.rcn}:</span> <span class="field-data">${profileRcn || ""}</span></div>` : ""}
      ${config.includeNif ? `<div class="field-label"><span class="field-label">${labelsAr.nif}:</span> <span class="field-data">${profileNif || ""}</span></div>` : ""}
      ${config.includeNis ? `<div class="field-label"><span class="field-label">${labelsAr.nis}:</span> <span class="field-data">${profileNis || ""}</span></div>` : ""}
      ${config.includeRib ? `<div class="field-label"><span class="field-label">${labelsAr.rib}:</span> <span class="field-data">${profileRib || ""}</span></div>` : ""}
      ${config.includeBankName ? `<div class="field-label"><span class="field-label">${labelsAr.bankName}:</span> <span class="field-data">${profileBankName || ""}</span></div>` : ""}
      ${config.includeCapitalSocial ? `<div class="field-label"><span class="field-label">${labelsAr.capitalSocial}:</span> <span class="field-data">${profileFundCapital ? String(profileFundCapital) : ""}</span></div>` : ""}
    </div>
  </div>

  <div class="technicalfile-top-body">
    <div class="technicalfile-title" dir="${selectedLanguage === 'AR' ? 'rtl' : 'ltr'}">${tInv.technicalFileTitle || "Technical File"}</div>
    <div class="customer-section">
      <div class="customer-left-column">
        <div class="customer-field"><span class="customer-label">${tInv.client}:</span> <span class="customer-value">${lastCustomer ? lastCustomer.fullName : tInv.noClient}</span></div>
        ${lastCustomer?.address ? `<div class="customer-field"><span class="customer-label">${tInv.address}:</span> <span class="customer-value">${lastCustomer.address}</span></div>` : ""}
        ${lastCustomer?.phone ? `<div class="customer-field"><span class="customer-label">${tInv.phone}:</span> <span class="customer-value">${lastCustomer.phone}</span></div>` : ""}
        ${lastCustomer?.email ? `<div class="customer-field"><span class="customer-label">${tInv.email}:</span> <span class="customer-value">${lastCustomer.email}</span></div>` : ""}
      </div>
      <div class="customer-right-column">
        ${lastCustomer?.rcn ? `<div class="customer-field"><span class="customer-label">RCN:</span> <span class="customer-value">${lastCustomer.rcn}</span></div>` : ""}
        ${lastCustomer?.nif ? `<div class="customer-field"><span class="customer-label">NIF:</span> <span class="customer-value">${lastCustomer.nif}</span></div>` : ""}
        ${lastCustomer?.nis ? `<div class="customer-field"><span class="customer-label">NIS:</span> <span class="customer-value">${lastCustomer.nis}</span></div>` : ""}
        ${lastCustomer?.rib ? `<div class="customer-field"><span class="customer-label">RIB:</span> <span class="customer-value">${lastCustomer.rib}</span></div>` : ""}
      </div>
    </div>
    <div class="date-section">
      ${config.technicalFileLocationDateLabelText || tInv.datePrefix} ${todayDate}
    </div>
  </div>
  `;

  // Generate Production Line Section (Optional) - Just name and description
  const generateProductionLineHTML = () => {
    if (!includeProductionLine) return '';
    
    return `
    <div class="production-line-section" dir="${selectedLanguage === 'AR' ? 'rtl' : 'ltr'}">
      ${productionLineName ? `<div class="production-line-name">${productionLineName}</div>` : ''}
      ${productionLineDescription ? `<div class="production-line-description">${productionLineDescription}</div>` : ""}
    </div>`;
  };

  // Generate Models Section - Following template structure
  const generateModelsHTML = () => {
    if (!machineModels || machineModels.length === 0) return '';

    const modelsHTML = machineModels.map((model, index) => {
      // Get specs for this model - support both modelSpecs relation and JSON fields
      const modelSpecs = model.modelSpecs || [];
      
      // Generate specs list (formatted like template - each spec on its own line)
      let specsHTML = '';
      
      // First, check if we have modelSpecs from the relation table
      if (modelSpecs.length > 0) {
        const specsPerColumn = Math.ceil(modelSpecs.length / 3);
        
        specsHTML = `<div class="specs-grid">`;
        
        // Column 1
        specsHTML += `<div class="specs-column">`;
        modelSpecs.slice(0, specsPerColumn).forEach(spec => {
          if (spec.specDefinition) {
            const specLabel = getSpecLabel(spec.specDefinition, selectedLanguage);
            const specValue = spec.value || '-';
            const specUnit = spec.specDefinition.unit || '';
            specsHTML += `<div class="spec-row"><span class="spec-label">${specLabel}:</span> <span class="spec-value">${specValue} ${specUnit}</span></div>`;
          }
        });
        specsHTML += `</div>`;
        
        // Column 2
        specsHTML += `<div class="specs-column">`;
        modelSpecs.slice(specsPerColumn, specsPerColumn * 2).forEach(spec => {
          if (spec.specDefinition) {
            const specLabel = getSpecLabel(spec.specDefinition, selectedLanguage);
            const specValue = spec.value || '-';
            const specUnit = spec.specDefinition.unit || '';
            specsHTML += `<div class="spec-row"><span class="spec-label">${specLabel}:</span> <span class="spec-value">${specValue} ${specUnit}</span></div>`;
          }
        });
        specsHTML += `</div>`;
        
        // Column 3
        specsHTML += `<div class="specs-column">`;
        modelSpecs.slice(specsPerColumn * 2).forEach(spec => {
          if (spec.specDefinition) {
            const specLabel = getSpecLabel(spec.specDefinition, selectedLanguage);
            const specValue = spec.value || '-';
            const specUnit = spec.specDefinition.unit || '';
            specsHTML += `<div class="spec-row"><span class="spec-label">${specLabel}:</span> <span class="spec-value">${specValue} ${specUnit}</span></div>`;
          }
        });
        specsHTML += `</div>`;
        
        specsHTML += `</div>`;
      } 
      // Fallback to JSON spec fields if no modelSpecs relation
      else {
        const allSpecs: { label: string; value: string; unit?: string }[] = [];
        
        // Process mechanicalSpecs
        if (model.mechanicalSpecs && typeof model.mechanicalSpecs === 'object') {
          Object.entries(model.mechanicalSpecs).forEach(([key, val]) => {
            if (val !== null && val !== undefined) {
              allSpecs.push({
                label: key,
                value: String(val),
              });
            }
          });
        }
        
        // Process electricalSpecs
        if (model.electricalSpecs && typeof model.electricalSpecs === 'object') {
          Object.entries(model.electricalSpecs).forEach(([key, val]) => {
            if (val !== null && val !== undefined) {
              allSpecs.push({
                label: key,
                value: String(val),
              });
            }
          });
        }
        
        // Process physicalSpecs
        if (model.physicalSpecs && typeof model.physicalSpecs === 'object') {
          Object.entries(model.physicalSpecs).forEach(([key, val]) => {
            if (val !== null && val !== undefined) {
              allSpecs.push({
                label: key,
                value: String(val),
              });
            }
          });
        }
        
        // Generate specs HTML in 3 columns from JSON fields
        if (allSpecs.length > 0) {
          const specsPerColumn = Math.ceil(allSpecs.length / 3);
          
          specsHTML = `<div class="specs-grid">`;
          
          // Column 1
          specsHTML += `<div class="specs-column">`;
          allSpecs.slice(0, specsPerColumn).forEach(spec => {
            specsHTML += `<div class="spec-row"><span class="spec-label">${spec.label}:</span> <span class="spec-value">${spec.value}</span></div>`;
          });
          specsHTML += `</div>`;
          
          // Column 2
          specsHTML += `<div class="specs-column">`;
          allSpecs.slice(specsPerColumn, specsPerColumn * 2).forEach(spec => {
            specsHTML += `<div class="spec-row"><span class="spec-label">${spec.label}:</span> <span class="spec-value">${spec.value}</span></div>`;
          });
          specsHTML += `</div>`;
          
          // Column 3
          specsHTML += `<div class="specs-column">`;
          allSpecs.slice(specsPerColumn * 2).forEach(spec => {
            specsHTML += `<div class="spec-row"><span class="spec-label">${spec.label}:</span> <span class="spec-value">${spec.value}</span></div>`;
          });
          specsHTML += `</div>`;
          
          specsHTML += `</div>`;
        }
      }

      // Format machine header like template: "1/ Machine Name CODE"
      const machineNumber = `${index + 1}/`;
      const machineName = model.name;
      const machineCode = model.code || '';
      
      return `
      <div class="model-section" dir="${selectedLanguage === 'AR' ? 'rtl' : 'ltr'}">
        <div class="model-header">
          <span class="model-number">${machineNumber}</span>
          <span class="model-name">${machineName}${machineCode ? ` ${machineCode}` : ''}</span>
        </div>
        ${specsHTML}
        ${model.description ? `<div class="model-description">${model.description}</div>` : ""}
      </div>`;
    }).join('');

    // Return models without the "Models" section title (cleaner look like template)
    return `<div class="models-container" dir="${selectedLanguage === 'AR' ? 'rtl' : 'ltr'}">${modelsHTML}</div>`;
  };

  // Generate Notes Section - Just content, no title
  const generateNotesHTML = () => {
    if (!notes) return '';
    
    return `
    <div class="notes-section" dir="${selectedLanguage === 'AR' ? 'rtl' : 'ltr'}">
      <div class="notes-content">${notes}</div>
    </div>`;
  };

  const generateFooterHTML = () => {
    const signaturePosition = config.technicalFileSignaturePosition || "right";
    const signatureCount = config.technicalFileSignatureCount || 2;
    const signatureLineWidth = config.technicalFileSignatureLineWidth || 150;
    let signatureHTML = '';

    if (signatureCount === 1) {
      if (config.technicalFileIncludeLeftSignature !== false) {
        const justifyContentStyle = signaturePosition === 'left' ? 'justify-content: flex-start;' :
                                    signaturePosition === 'middle' ? 'justify-content: center;' :
                                    'justify-content: flex-end;';
        signatureHTML = `
      <div class="signature-line" style="${justifyContentStyle}" dir="ltr">
        <div class="signature-box" style="width: auto; text-align: center;">
          <div class="signature-line-visual" style="width: ${signatureLineWidth}px;"></div>
          <div class="signature-label" style="text-align: center;">${config.technicalFileSignatureLeftLabelText || tInv.signature.manager}</div>
        </div>
      </div>`;
      }
    } else {
      if (config.technicalFileIncludeLeftSignature !== false || config.technicalFileIncludeRightSignature !== false) {
        signatureHTML = '<div class="signature-line" dir="ltr">';
        if (config.technicalFileIncludeLeftSignature !== false) {
          signatureHTML += `
        <div class="signature-box" style="position: relative; left: ${config.technicalFileLeftSignatureOffsetX || 0}px; top: ${config.technicalFileLeftSignatureOffsetY || 0}px;">
          <div class="signature-line-visual" style="width: ${signatureLineWidth}px;"></div>
          <div class="signature-label" style="text-align: center;">${config.technicalFileSignatureLeftLabelText || tInv.signature.manager}</div>
        </div>`;
        }
        if (config.technicalFileIncludeRightSignature !== false) {
          signatureHTML += `
        <div class="signature-box" style="position: relative; left: ${config.technicalFileRightSignatureOffsetX || 0}px; top: ${config.technicalFileRightSignatureOffsetY || 0}px;">
          <div class="signature-line-visual" style="width: ${signatureLineWidth}px;"></div>
          <div class="signature-label" style="text-align: center;">${config.technicalFileSignatureRightLabelText || tInv.signature.client}</div>
        </div>`;
        }
        signatureHTML += '</div>';
      }
    }

    return `
  <div class="footer-section" dir="${selectedLanguage === 'AR' ? 'rtl' : 'ltr'}">
    ${signatureHTML}
  </div>`;
  };

  const generatePageNumberHTML = () => `<div class="page-number">1 / 1</div>`;

  const generateQrCodeHTML = () => {
    if (!config.technicalFileIncludeQrCode) return '';
    const qrCodeSize = config.technicalFileQrCodeSize || 50;
    const offsetStyle = `right: ${10 + (config.technicalFileQrCodeOffsetX || 0)}px; bottom: ${15 + (config.technicalFileQrCodeOffsetY || 0)}px;`;
    
    if (qrCodeImageUrl) {
      return `
      <div class="qr-code-placeholder" style="width: ${qrCodeSize}px; height: ${qrCodeSize}px; position: absolute; ${offsetStyle}">
        <img src="${qrCodeImageUrl}" alt="QR Code" style="width: 100%; height: 100%; object-fit: contain;" />
      </div>`;
    }
    return `
    <div class="qr-code-placeholder" style="width: ${qrCodeSize}px; height: ${qrCodeSize}px; ${offsetStyle}">
      <div style="width: 100%; height: 100%; border: 2px dashed #999; display: flex; align-items: center; justify-content: center; font-size: ${qrCodeSize * 0.3}px; color: #999; background: repeating-linear-gradient(45deg, #f5f5f5, #f5f5f5 10px, #fafafa 10px, #fafafa 20px);">QR</div>
    </div>`;
  };

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { margin: 0; padding: 0; }
    @page { size: A4; margin: 0; width: 210mm; height: 297mm; }
    @media print { body { margin: 0; padding: 0; } .page { margin: 0; padding: 0; page-break-after: always; } }
    body { font-family: Arial, sans-serif; font-size: 12px; color: #000; background: #f5f5f5; display: flex; flex-direction: column; align-items: center; padding: 20px 0; }
    .page { width: 210mm; height: 297mm; margin: 0 auto; background: white; position: relative; padding: ${config.technicalFilePageBorderMargin || 10}px; box-sizing: border-box; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
    @media print { body { background: white; padding: 0; margin: 0; } .page { margin: 0 !important; box-shadow: none !important; height: auto !important; min-height: 297mm !important; max-height: 297mm !important; page-break-after: always !important; page-break-inside: avoid; orphans: 0; widows: 0; } }
    .page-content { flex: 1; display: flex; flex-direction: column; }
    .top-section { text-align: center; margin-bottom: ${config.technicalFileHeaderSectionMargin ? config.technicalFileHeaderSectionMargin / 3.78 : 0}mm; }
    .company-name { font-family: ${companyNameFontFamily}; font-size: ${config.companyNameFontSize}px; color: ${config.companyNameTextColor}; font-weight: bold; text-transform: uppercase; margin-bottom: 2.65mm; line-height: ${config.companyNameLineSpacing || 0.5}; }
    .activity-ar { font-family: ${descriptionFontFamily}; font-size: ${config.descriptionFontSize}px; color: ${config.descriptionTextColor}; direction: rtl; text-align: center; margin-bottom: ${config.technicalFileHeaderSectionMargin ? config.technicalFileHeaderSectionMargin / 3.78 : 0}mm; line-height: ${config.descriptionLineSpacing || 0.5}; }
    .activity-fr-en { font-family: ${descriptionFontFamily}; font-size: ${config.descriptionFontSize}px; color: ${config.descriptionTextColor}; direction: ltr; text-align: center; margin-bottom: ${config.technicalFileHeaderSectionMargin ? config.technicalFileHeaderSectionMargin / 3.78 : 0}mm; line-height: ${config.descriptionLineSpacing || 0.5}; }
    .middle-section { display: flex; justify-content: space-between; align-items: flex-start; gap: 5.29mm; margin-bottom: 7.94mm; }
    .left-column { flex: 1; text-align: left; direction: ${config.leftPartDirection.toLowerCase()}; }
    .right-column { flex: 1; text-align: ${config.rightPartDirection === 'RTL' ? 'right' : 'left'}; direction: ${config.rightPartDirection.toLowerCase()}; }
    .center-column { flex: 1; display: flex; justify-content: center; align-items: center; position: relative; }
    .logo-placeholder { width: ${logoMaxWidth}px; height: ${logoMaxHeight}px; border: 1px solid #ccc; display: flex; align-items: center; justify-content: center; background: #f5f5f5; transform: translate(${config.logoOffsetX}px, ${config.logoOffsetY}px); }
    .field-label { margin-bottom: ${8 * config.labelLineSpacing}px; font-family: ${labelFontFamily}; font-size: ${config.labelFontSize}px; color: ${config.labelTextColor}; }
    .field-data { font-family: ${dataFontFamily}; font-size: ${config.dataFontSize}px; color: ${config.dataTextColor}; }
    .technicalfile-top-body { margin-bottom: ${config.technicalFileFactureNumberMargin ? config.technicalFileFactureNumberMargin / 3.78 : 0}mm; direction: ${config.technicalFileTopBodyDirection === 'RTL' ? 'rtl' : 'ltr'}; }
    .technicalfile-title { font-family: ${titleFontFamily}; font-size: ${config.technicalFileTitleFontSize || 16}px; color: ${config.technicalFileTitleTextColor || "#000000"}; font-weight: ${config.technicalFileTitleBold ? 'bold' : 'normal'}; text-decoration: ${config.technicalFileTitleUnderline ? 'underline' : 'none'}; margin-bottom: ${10 * (config.technicalFileTitleLineSpacing || 0.5) / 3.78}mm; line-height: ${config.technicalFileTitleLineSpacing || 0.5}; text-align: ${config.technicalFileTitlePosition || 'center'}; letter-spacing: ${config.technicalFileTitleLetterSpacing || 0}px; }
    .customer-section { display: flex; gap: 8mm; padding: 3mm; border-bottom: 1px solid #e0e0e0; text-align: ${config.technicalFileClientInfoPosition || 'left'}; background: #f9f9f9; }
    .customer-left-column { flex: 1; min-width: 60mm; display: flex; flex-direction: column; gap: 2mm; }
    .customer-right-column { flex: 1; display: flex; flex-direction: column; gap: 2mm; }
    .customer-label { font-family: ${clientLabelFontFamily}; font-size: ${config.technicalFileClientLabelFontSize || 12}px; color: ${config.technicalFileClientLabelTextColor || "#000000"}; font-weight: ${config.technicalFileClientLabelBold ? 'bold' : 'normal'}; text-decoration: ${config.technicalFileClientLabelUnderline ? 'underline' : 'none'}; line-height: ${config.technicalFileClientLabelLineSpacing || 1}; letter-spacing: ${config.technicalFileClientLabelLetterSpacing || 0}px; }
    .customer-value { font-family: ${clientValueFontFamily}; font-size: ${config.technicalFileClientValueFontSize || 12}px; color: ${config.technicalFileClientValueTextColor || "#000000"}; font-weight: ${config.technicalFileClientValueBold ? 'bold' : 'normal'}; text-decoration: ${config.technicalFileClientValueUnderline ? 'underline' : 'none'}; line-height: ${config.technicalFileClientValueLineSpacing || 1}; letter-spacing: ${config.technicalFileClientValueLetterSpacing || 0}px; }
    .customer-field { display: flex; gap: 4mm; }
    .date-section { margin-bottom: ${config.technicalFileDateMargin ? config.technicalFileDateMargin / 3.78 : 1.32}mm; font-family: ${dateFontFamily}; font-size: ${config.technicalFileDateFontSize || 12}px; color: ${config.technicalFileDateTextColor || "#000000"}; font-weight: ${config.technicalFileDateBold ? 'bold' : 'normal'}; text-decoration: ${config.technicalFileDateUnderline ? 'underline' : 'none'}; line-height: ${config.technicalFileDateLineSpacing || 1}; letter-spacing: ${config.technicalFileDateLetterSpacing || 0}px; text-align: ${config.technicalFileDatePosition || 'left'}; }
    
    /* Production Line Section */
    .production-line-section { margin: 5mm 0; padding: 5mm; border: 1px solid #ccc; background: #f9f9f9; page-break-inside: avoid; }
    .production-line-name { font-size: 14px; font-weight: bold; margin-bottom: 3mm; }
    .production-line-description { font-size: 11px; color: #555; line-height: 1.5; }
    
    /* Materials Title (for 'Matériaux à traiter' type headers) */
    .materials-title { font-size: 13px; font-weight: bold; margin-bottom: 3mm; color: #000; }
    
    /* Models Section */
    .models-container { margin: 5mm 0; }
    .model-section { margin-bottom: 5mm; padding: 5mm; border-bottom: 1px solid #ddd; background: #fff; page-break-inside: avoid; }
    .model-header { display: flex; align-items: baseline; gap: 3mm; margin-bottom: 3mm; }
    .model-number { font-size: 14px; font-weight: bold; color: #000; min-width: 8mm; }
    .model-name { font-size: 14px; font-weight: bold; color: #000; }
    
    /* Specs Grid - 3 columns */
    .specs-grid { display: flex; gap: 5mm; margin: 3mm 0; }
    .specs-column { flex: 1; }
    .spec-row { display: flex; justify-content: space-between; margin-bottom: 2mm; font-size: 10px; border-bottom: 1px dotted #eee; padding-bottom: 1mm; }
    .spec-label { color: #555; font-weight: 500; }
    .spec-value { color: #000; font-weight: 600; }
    
    /* Model Description */
    .model-description { margin-top: 3mm; font-size: 11px; color: #333; line-height: 1.5; padding: 2mm 0; }
    
    /* Notes Section */
    .notes-section { margin: 5mm 0; padding: 5mm; background: #fffbf0; border: 1px solid #e0d9c0; page-break-inside: avoid; }
    .notes-content { font-size: 10px; color: #333; line-height: 1.6; white-space: pre-wrap; }
    
    /* Section Title */
    .section-title { font-size: 14px; font-weight: bold; color: #000; margin-bottom: 4mm; padding-bottom: 2mm; border-bottom: 2px solid #000; }
    
    /* Footer */
    .footer-section { position: relative; margin-top: auto; padding-top: 3.97mm; padding-bottom: ${config.technicalFileSignatureSectionMargin ? config.technicalFileSignatureSectionMargin / 3.78 : 2.65}mm; border-top: 1px solid #000; page-break-inside: avoid; }
    .signature-line { display: flex; justify-content: space-between; margin-top: 5.29mm; padding: 0 7.94mm 0 7.94mm; margin-bottom: ${config.technicalFilePageNumberMargin ? config.technicalFilePageNumberMargin / 3.78 : 1.32}mm; }
    .signature-box { width: 45%; text-align: center; }
    .signature-line-visual { border-bottom: 1px solid #000; margin: 0 auto 2.65mm auto; height: 10.58mm; }
    .signature-label { font-weight: bold; text-align: center !important; width: 100%; display: block; }
    .page-number { position: absolute; bottom: ${5 + (config.technicalFilePageNumberOffsetY || 0)}mm; ${config.technicalFilePageNumberPosition === 'left' ? 'left: 10mm;' : ''} ${config.technicalFilePageNumberPosition === 'right' ? 'right: 10mm;' : ''} ${config.technicalFilePageNumberPosition === 'center' || !config.technicalFilePageNumberPosition ? 'left: 50%; transform: translateX(-50%);' : ''} ${config.technicalFilePageNumberPosition !== 'center' && config.technicalFilePageNumberPosition ? `transform: translateX(${config.technicalFilePageNumberOffsetX || 0}px);` : ''} font-family: ${pageNumberFontFamily}; font-size: ${config.technicalFilePageNumberFontSize || 10}px; color: ${config.technicalFilePageNumberTextColor || "#666"}; text-align: center; }
    .qr-code-placeholder { position: absolute; z-index: 10; }
  </style>
</head>
<body>
<div class="page" data-page="1">
  <div class="page-content">
    ${generateHeaderHTML()}
    ${generateProductionLineHTML()}
    ${generateModelsHTML()}
    ${generateNotesHTML()}
  </div>
  ${generateFooterHTML()}
  ${generateQrCodeHTML()}
  ${generatePageNumberHTML()}
</div>
</body>
</html>`;
};

// --- PDF Generation ---

export const generatePDFFromHTML = async (
  previewHTML: string,
  fileName: string = `TechnicalFile_${getTodayDate().replace(/\//g, '-')}.pdf`
): Promise<void> => {
  const pdfHTML = previewHTML
    .replace('margin: 0 auto 20px auto;', 'margin: 0 auto 0 auto;');

  const container = document.createElement('div');
  Object.assign(container.style, {
    position: 'absolute', left: '-9999px', top: '0', background: 'white', padding: '0'
  });
  container.innerHTML = pdfHTML;
  document.body.appendChild(container);

  await new Promise<void>((resolve) => {
    const images = container.querySelectorAll('img');
    if (images.length === 0) return resolve();
    let loaded = 0;
    images.forEach((img) => {
      const finish = () => { loaded++; if (loaded === images.length) resolve(); };
      if (img.complete) loaded++;
      else { img.onload = finish; img.onerror = finish; }
    });
    if (loaded === images.length) resolve();
  });

  const html2canvas = (await import('html2canvas')).default;
  const jsPDF = (await import('jspdf')).default;
  const pdfWidth = 210;
  const pdf = new jsPDF('p', 'mm', 'a4');
  const pageElements = Array.from(container.querySelectorAll('.page'));

  for (let i = 0; i < pageElements.length; i++) {
    const pageElement = pageElements[i] as HTMLElement;
    if (pageElement.innerHTML.trim() === '') continue;

    const pageCanvas = await html2canvas(pageElement, {
      scale: 1.5,
      useCORS: true,
      logging: false,
      windowWidth: pdfWidth,
      windowHeight: 297,
    });

    const imgData = pageCanvas.toDataURL('image/jpeg', 0.95);
    if (i > 0) pdf.addPage();
    pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, (pageCanvas.height * pdfWidth) / pageCanvas.width);
  }

  document.body.removeChild(container);
  pdf.save(fileName);
};
