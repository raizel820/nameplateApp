/**
 * Nameplate Preview Utilities
 * Functions for generating machine model nameplate previews and PDFs
 */

// --- Types ---

export interface Company {
  id: string;
  name: string;
  phoneNumbers?: string[];
  emails?: string[];
  address?: string;
  nif?: string;
  nis?: string;
  rcn?: string;
  rib?: string;
  logos?: Array<{
    id: string;
    filename: string;
    url: string;
    isActive: boolean;
  }>;
  activeLogoId?: string;
}

export interface MachineModel {
  id: string;
  name: string;
  code: string;
  isManufactured: boolean;
  family?: {
    id: string;
    name: string;
  };
  modelSpecs?: Array<{
    id: string;
    specDefinitionId: string;
    specDefinition: {
      id: string;
      code: string;
      unit?: string;
      labelEn?: string;
      labelFr?: string;
      labelAr?: string;
      category?: string;
    };
    value?: string;
    sortOrder: number;
  }>;
}

export interface NameplateConfig {
  // Toggle
  useInNameplate: boolean;

  // Header settings
  nameplateLogoScaling: number;
  nameplateLogoOffsetX: number;
  nameplateLogoOffsetY: number;

  // Company name settings
  nameplateCompanyNameFontFamily: string;
  nameplateCompanyNameFontSize: number;
  nameplateCompanyNameTextColor: string;
  nameplateCompanyNameBold: boolean;

  // Machine name settings
  nameplateMachineNameFontFamily: string;
  nameplateMachineNameFontSize: number;
  nameplateMachineNameTextColor: string;
  nameplateMachineNameBold: boolean;

  // Spec label settings
  nameplateSpecLabelFontFamily: string;
  nameplateSpecLabelFontSize: number;
  nameplateSpecLabelTextColor: string;
  nameplateSpecLabelBold: boolean;

  // Spec value settings
  nameplateSpecValueFontFamily: string;
  nameplateSpecValueFontSize: number;
  nameplateSpecValueTextColor: string;
  nameplateSpecValueBold: boolean;

  // Manufacturing info settings
  nameplateManufacturingInfoFontFamily: string;
  nameplateManufacturingInfoFontSize: number;
  nameplateManufacturingInfoTextColor: string;

  // Company info settings
  nameplateCompanyInfoFontFamily: string;
  nameplateCompanyInfoFontSize: number;
  nameplateCompanyInfoTextColor: string;

  // Layout settings
  nameplateDirection: string; // LTR or RTL
  nameplateLanguage: string; // FR, EN, AR
  nameplatePadding: number;
  nameplateBorderWidth: number;
  nameplateBorderColor: string;
  nameplateBackgroundColor: string;

  // Selected specs (JSON array of spec definition IDs)
  nameplateSelectedSpecIds: string;

  // Manufacturing place
  nameplateManufacturingPlace: string;

  // Which company fields to include
  nameplateIncludeAddress: boolean;
  nameplateIncludePhone: boolean;
  nameplateIncludeEmail: boolean;
  nameplateIncludeNif: boolean;
  nameplateIncludeNis: boolean;
  nameplateIncludeRcn: boolean;
  nameplateIncludeRib: boolean;

  // "Made in Algeria" text settings
  nameplateIncludeMadeInAlgeria: boolean;
  nameplateMadeInAlgeriaText: string;
  nameplateMadeInAlgeriaFontFamily: string;
  nameplateMadeInAlgeriaFontSize: number;
  nameplateMadeInAlgeriaTextColor: string;
  nameplateMadeInAlgeriaBold: boolean;
}

export interface NameplatePreviewData {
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
  company: Company;
  logoBase64: string;
  config: NameplateConfig;
  language: 'FR' | 'EN' | 'AR';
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

/**
 * Select specs for nameplate (max 4 specs)
 */
export const selectSpecsForNameplate = (
  modelSpecs: MachineModel['modelSpecs'] = [],
  selectedSpecIds: string[] | undefined,
  maxSpecs: number = 4
): MachineModel['modelSpecs'] => {
  if (!modelSpecs || modelSpecs.length === 0) return [];

  // If selected IDs provided, use those
  if (selectedSpecIds && selectedSpecIds.length > 0) {
    const selected = modelSpecs.filter(ms => selectedSpecIds.includes(ms.specDefinitionId));
    // If we have fewer than max, fill from remaining by sortOrder
    if (selected.length < maxSpecs) {
      const remaining = modelSpecs
        .filter(ms => !selectedSpecIds.includes(ms.specDefinitionId))
        .sort((a, b) => a.sortOrder - b.sortOrder);
      const needed = Math.min(maxSpecs - selected.length, remaining.length);
      return [...selected, ...remaining.slice(0, needed)];
    }
    return selected.slice(0, maxSpecs);
  }

  // No selection provided, use first maxSpecs by sortOrder
  return modelSpecs
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .slice(0, maxSpecs);
};

/**
 * Prepare nameplate data from model and options
 */
export const prepareNameplateData = async (
  model: MachineModel,
  company: Company,
  config: NameplateConfig,
  options: {
    selectedSpecIds?: string[];
    serialNumber?: string;
    manufacturingDate?: string;
    manufacturingPlace?: string;
  } = {}
): Promise<NameplatePreviewData | null> => {
  try {
    if (!model.isManufactured) {
      console.error('Cannot generate nameplate for non-manufactured model');
      return null;
    }

    // Get selected specs (max 4)
    const selectedModelSpecs = selectSpecsForNameplate(
      model.modelSpecs,
      options.selectedSpecIds
        ? JSON.parse(options.selectedSpecIds)
        : config.nameplateSelectedSpecIds
          ? JSON.parse(config.nameplateSelectedSpecIds)
          : undefined
    );

    // Format specs for display
    const selectedSpecs = selectedModelSpecs.map(ms => ({
      label: {
        en: ms.specDefinition.labelEn || ms.specDefinition.code || '',
        fr: ms.specDefinition.labelFr || ms.specDefinition.code || '',
        ar: ms.specDefinition.labelAr || ms.specDefinition.code || '',
      },
      value: ms.value || '',
      unit: ms.specDefinition.unit || null,
    }));

    // Get full machine name
    const fullName = model.family
      ? `${model.family.name} ${model.name}`
      : model.name;

    // Get serial number (use provided or generate)
    const serialNumber = options.serialNumber || `SN-${getCurrentYear()}-0001`;

    // Get manufacturing date
    const manufacturingDate = options.manufacturingDate || getTodayDate();

    // Get manufacturing place
    const manufacturingPlace = options.manufacturingPlace || config.nameplateManufacturingPlace;

    // Get logo as base64
    const logoBase64 = await getLogoAsBase64(company);

    // Determine language
    const language = (config.nameplateLanguage as 'FR' | 'EN' | 'AR') || 'FR';

    return {
      model: {
        id: model.id,
        fullName,
        code: model.code,
        isManufactured: model.isManufactured,
      },
      selectedSpecs,
      serialNumber,
      manufacturingDate,
      manufacturingPlace,
      madeInAlgeriaText: config.nameplateMadeInAlgeriaText || 'Made in Algeria',
      company,
      logoBase64,
      config,
      language,
    };
  } catch (error) {
    console.error('Error preparing nameplate data:', error);
    return null;
  }
};

/**
 * Get company logo as base64 string
 */
const getLogoAsBase64 = async (company: Company): Promise<string> => {
  try {
    const activeLogo = company.logos?.find(
      logo => logo.isActive || logo.id === company.activeLogoId
    );

    if (!activeLogo) {
      return '';
    }

    // Fetch logo and convert to base64
    const response = await fetch(activeLogo.url);
    const buffer = await response.arrayBuffer();
    const base64 = btoa(
      new Uint8Array(buffer).reduce((data, byte) => data + String.fromCharCode(byte), '')
    );

    return `data:${activeLogo.filename.split('.').pop()};base64,${base64}`;
  } catch (error) {
    console.error('Error fetching logo:', error);
    return '';
  }
};

/**
 * Generate HTML for nameplate preview
 */
export const generatePreviewHTML = (data: NameplatePreviewData): string => {
  const {
    model,
    selectedSpecs,
    serialNumber,
    manufacturingDate,
    manufacturingPlace,
    madeInAlgeriaText,
    company,
    logoBase64,
    config,
    language,
  } = data;

  if (!config.useInNameplate) {
    return '<div class="error">Nameplates are disabled in settings</div>';
  }

  // Font family mapping
  const fontFamilyMap: Record<string, string> = {
    HELVETICA: 'Helvetica, Arial, sans-serif',
    TIMES_ROMAN: 'Times New Roman, serif',
    COURIER: 'Courier, monospace',
    ARIAL: 'Arial, sans-serif',
  };

  const companyNameFontFamily =
    fontFamilyMap[config.nameplateCompanyNameFontFamily] || 'Arial, sans-serif';
  const machineNameFontFamily =
    fontFamilyMap[config.nameplateMachineNameFontFamily] || 'Arial, sans-serif';
  const specLabelFontFamily =
    fontFamilyMap[config.nameplateSpecLabelFontFamily] || 'Arial, sans-serif';
  const specValueFontFamily =
    fontFamilyMap[config.nameplateSpecValueFontFamily] || 'Arial, sans-serif';
  const manufacturingInfoFontFamily =
    fontFamilyMap[config.nameplateManufacturingInfoFontFamily] || 'Arial, sans-serif';
  const companyInfoFontFamily =
    fontFamilyMap[config.nameplateCompanyInfoFontFamily] || 'Arial, sans-serif';
  const madeInAlgeriaFontFamily =
    fontFamilyMap[config.nameplateMadeInAlgeriaFontFamily] || 'Arial, sans-serif';

  const dir = config.nameplateDirection === 'RTL' ? 'rtl' : 'ltr';

  // Get label based on language
  const getLabel = (labels: { en: string; fr: string; ar: string }): string => {
    return labels[language.toLowerCase()] || labels.en;
  };

  // Spec labels translations
  const specLabels: Record<string, { en: string; fr: string; ar: string }> = {
    serialNumber: {
      en: 'Serial Number',
      fr: 'Numéro de série',
      ar: 'رقم التسلسل',
    },
    date: {
      en: 'Manufacturing Date',
      fr: 'Date de fabrication',
      ar: 'تاريخ التصنيع',
    },
    place: {
      en: 'Manufacturing Place',
      fr: 'Lieu de fabrication',
      ar: 'مكان التصنيع',
    },
  };

  return `
<!DOCTYPE html>
<html lang="${language.toLowerCase()}" dir="${dir}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Machine Nameplate</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    .nameplate {
      width: 150mm;
      min-height: 100mm;
      padding: ${config.nameplatePadding}px;
      border: ${config.nameplateBorderWidth}px solid ${config.nameplateBorderColor};
      background-color: ${config.nameplateBackgroundColor};
      display: flex;
      flex-direction: column;
      gap: 12px;
      font-family: Arial, sans-serif;
      position: relative;
    }

    .nameplate-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 8px;
    }

    .company-logo {
      max-width: 80px;
      max-height: 80px;
      object-fit: contain;
    }

    .company-name {
      font-family: ${companyNameFontFamily};
      font-size: ${config.nameplateCompanyNameFontSize}px;
      color: ${config.nameplateCompanyNameTextColor};
      font-weight: ${config.nameplateCompanyNameBold ? 'bold' : 'normal'};
      text-align: center;
      flex: 1;
    }

    .machine-name {
      font-family: ${machineNameFontFamily};
      font-size: ${config.nameplateMachineNameFontSize}px;
      color: ${config.nameplateMachineNameTextColor};
      font-weight: ${config.nameplateMachineNameBold ? 'bold' : 'normal'};
      text-align: center;
      border-bottom: 2px solid ${config.nameplateBorderColor};
      padding-bottom: 8px;
      margin-bottom: 12px;
    }

    .specs-container {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .spec-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }

    .spec-label {
      font-family: ${specLabelFontFamily};
      font-size: ${config.nameplateSpecLabelFontSize}px;
      color: ${config.nameplateSpecLabelTextColor};
      font-weight: ${config.nameplateSpecLabelBold ? 'bold' : 'normal'};
      flex-shrink: 0;
    }

    .spec-value {
      font-family: ${specValueFontFamily};
      font-size: ${config.nameplateSpecValueFontSize}px;
      color: ${config.nameplateSpecValueTextColor};
      font-weight: ${config.nameplateSpecValueBold ? 'bold' : 'normal'};
      text-align: ${language === 'AR' ? 'left' : 'right'};
      flex: 1;
    }

    .manufacturing-info {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-family: ${manufacturingInfoFontFamily};
      font-size: ${config.nameplateManufacturingInfoFontSize}px;
      color: ${config.nameplateManufacturingInfoTextColor};
      margin-top: 8px;
      padding-top: 8px;
      border-top: 1px solid ${config.nameplateBorderColor};
    }

    .manufacturing-info-row {
      display: flex;
      justify-content: space-between;
      gap: 8px;
    }

    .made-in-algeria {
      font-family: ${madeInAlgeriaFontFamily};
      font-size: ${config.nameplateMadeInAlgeriaFontSize}px;
      color: ${config.nameplateMadeInAlgeriaTextColor};
      font-weight: ${config.nameplateMadeInAlgeriaBold ? 'bold' : 'normal'};
      text-align: center;
      margin-top: 8px;
      padding: 8px;
      border: 2px solid ${config.nameplateBorderColor};
      font-weight: bold;
    }

    .company-contact {
      display: flex;
      flex-direction: column;
      gap: 2px;
      font-family: ${companyInfoFontFamily};
      font-size: ${config.nameplateCompanyInfoFontSize}px;
      color: ${config.nameplateCompanyInfoTextColor};
      margin-top: auto;
      padding-top: 8px;
      border-top: 1px solid ${config.nameplateBorderColor};
    }

    .contact-row {
      display: flex;
      gap: 4px;
    }

    .contact-label {
      font-weight: bold;
      flex-shrink: 0;
    }

    /* RTL support for Arabic */
    [dir="rtl"] .spec-row,
    [dir="rtl"] .manufacturing-info-row,
    [dir="rtl"] .contact-row {
      flex-direction: row-reverse;
    }

    @media print {
      .nameplate {
        border: 2px solid #000 !important;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
    }
  </style>
</head>
<body>
  <div class="nameplate">
    <!-- Header: Logo and Company Name -->
    <div class="nameplate-header">
      ${logoBase64 ? `<img src="${logoBase64}" class="company-logo" alt="Logo" />` : ''}
      <div class="company-name">${company.name}</div>
      <div style="width: 80px;"></div>
    </div>

    <!-- Machine Name -->
    <div class="machine-name">${model.fullName}</div>
    <div style="text-align: center; font-size: 14px; margin-bottom: 8px;">${model.code}</div>

    <!-- Specifications (max 4) -->
    ${selectedSpecs.length > 0 ? `
    <div class="specs-container">
      ${selectedSpecs.map(spec => `
        <div class="spec-row">
          <span class="spec-label">${getLabel(spec.label)}:</span>
          <span class="spec-value">${spec.value}${spec.unit ? ' ' + spec.unit : ''}</span>
        </div>
      `).join('')}
    </div>
    ` : ''}

    <!-- Manufacturing Info -->
    <div class="manufacturing-info">
      <div class="manufacturing-info-row">
        <span class="contact-label">${getLabel(specLabels.serialNumber)}:</span>
        <span>${serialNumber}</span>
      </div>
      <div class="manufacturing-info-row">
        <span class="contact-label">${getLabel(specLabels.date)}:</span>
        <span>${manufacturingDate}</span>
      </div>
      <div class="manufacturing-info-row">
        <span class="contact-label">${getLabel(specLabels.place)}:</span>
        <span>${manufacturingPlace}</span>
      </div>
    </div>

    <!-- Made in Algeria -->
    ${config.nameplateIncludeMadeInAlgeria ? `
    <div class="made-in-algeria">${madeInAlgeriaText}</div>
    ` : ''}

    <!-- Company Contact Info -->
    <div class="company-contact">
      ${config.nameplateIncludeAddress && company.address ? `
        <div class="contact-row">
          <span class="contact-label">Address:</span>
          <span>${company.address}</span>
        </div>
      ` : ''}
      ${config.nameplateIncludePhone && company.phoneNumbers?.length ? `
        <div class="contact-row">
          <span class="contact-label">Tel:</span>
          <span>${company.phoneNumbers.join(', ')}</span>
        </div>
      ` : ''}
      ${config.nameplateIncludeEmail && company.emails?.length ? `
        <div class="contact-row">
          <span class="contact-label">Email:</span>
          <span>${company.emails.join(', ')}</span>
        </div>
      ` : ''}
      ${config.nameplateIncludeNif && company.nif ? `
        <div class="contact-row">
          <span class="contact-label">NIF:</span>
          <span>${company.nif}</span>
        </div>
      ` : ''}
      ${config.nameplateIncludeNis && company.nis ? `
        <div class="contact-row">
          <span class="contact-label">NIS:</span>
          <span>${company.nis}</span>
        </div>
      ` : ''}
      ${config.nameplateIncludeRcn && company.rcn ? `
        <div class="contact-row">
          <span class="contact-label">RCN:</span>
          <span>${company.rcn}</span>
        </div>
      ` : ''}
      ${config.nameplateIncludeRib && company.rib ? `
        <div class="contact-row">
          <span class="contact-label">RIB:</span>
          <span>${company.rib}</span>
        </div>
      ` : ''}
    </div>
  </div>
</body>
</html>
  `.trim();
};

/**
 * Generate PDF from HTML using html2canvas and jspdf
 */
export const generatePDFFromHTML = async (
  html: string,
  fileName: string = 'nameplate.pdf'
): Promise<void> => {
  if (typeof window === 'undefined') {
    throw new Error('PDF generation is only available in the browser');
  }

  const { default: html2canvas } = await import('html2canvas');
  const { default: jspdf } = await import('jspdf');

  // Create a container to render the HTML
  const container = document.createElement('div');
  container.innerHTML = html;
  container.style.position = 'fixed';
  container.style.left = '-9999px';
  container.style.top = '0';
  container.style.zIndex = '-1';
  document.body.appendChild(container);

  try {
    // Wait for images to load
    const images = container.querySelectorAll('img');
    await Promise.all(
      Array.from(images).map(
        img =>
          new Promise<void>((resolve) => {
            if (img.complete) {
              resolve();
            } else {
              img.onload = () => resolve();
              img.onerror = () => resolve();
            }
          })
      )
    );

    // Capture HTML as canvas
    const canvas = await html2canvas(container.querySelector('.nameplate') as HTMLElement, {
      scale: 2, // Higher scale for better quality
      useCORS: true,
      logging: false,
    });

    // Create PDF
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jspdf({
      orientation: canvas.width > canvas.height ? 'landscape' : 'portrait',
      unit: 'mm',
      format: [150, 100], // Fixed nameplate size
    });

    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);

    // Save PDF
    pdf.save(fileName);
  } finally {
    // Clean up
    document.body.removeChild(container);
  }
};

/**
 * Print HTML directly
 */
export const printHTMLWithIframe = async (html: string): Promise<void> => {
  if (typeof window === 'undefined') {
    throw new Error('Print is only available in the browser');
  }

  const iframe = document.createElement('iframe');
  iframe.style.display = 'none';
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!iframeDoc) {
    document.body.removeChild(iframe);
    throw new Error('Could not access iframe document');
  }

  iframeDoc.open();
  iframeDoc.write(html);
  iframeDoc.close();

  // Wait for resources to load
  await new Promise(resolve => setTimeout(resolve, 500));

  iframe.contentWindow?.print();

  // Clean up
  setTimeout(() => {
    document.body.removeChild(iframe);
  }, 1000);
};
