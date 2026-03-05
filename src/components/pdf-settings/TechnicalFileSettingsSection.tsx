"use client";

import { useState, useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTranslation } from "@/hooks/use-translation";
import { Eye, Loader2, QrCode, Copy, Shield, Download } from "lucide-react";
import { toast } from "sonner";
import { CURRENCIES, type ExchangeRate } from "@/lib/currencyUtils";
import type { QRCodeConfig } from "@/lib/qrCodeUtils";
import { defaultQRCodeConfig } from "@/lib/qrCodeUtils";

import {
  type Company as UtilCompany,
  type Customer as UtilCustomer,
  type MachineModel as UtilMachineModel,
  type PDFConfiguration as UtilPDFConfiguration,
  arrayBufferToBase64 as utilArrayBufferToBase64,
  getQrCodeDataUrls,
  generatePreviewHTML
} from "@/lib/technicalFilePreviewUtils";
import TechnicalFilePreviewDialog from "@/components/technical-file/TechnicalFilePreviewDialog";

interface Company {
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

interface Customer {
  id: string;
  fullName: string;
  shortName?: string;
  address?: string;
  city?: string;
  phone?: string;
  email?: string;
}

interface MachineModel {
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
  };
  modelSpecs?: {
    id: string;
    modelId: string;
    specDefinitionId: string;
    value?: string;
    sortOrder: number;
    specDefinition?: {
      id: string;
      code: string;
      type: string;
      unit?: string;
      labelFr?: string;
      labelEn?: string;
      labelAr?: string;
      category?: string;
    };
  }[];
  mechanicalSpecs?: Record<string, any> | null;
  electricalSpecs?: Record<string, any> | null;
  physicalSpecs?: Record<string, any> | null;
}

interface PDFConfiguration {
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

  // Technical File Top Body Part
  technicalFileTopBodyDirection?: "LTR" | "RTL";
  technicalFileTitlePosition?: "left" | "center" | "right";
  technicalFileTitleFontFamily?: "HELVETICA" | "TIMES_ROMAN" | "COURIER" | "ARIAL";
  technicalFileTitleFontSize?: number;
  technicalFileTitleTextColor?: string;
  technicalFileTitleLineSpacing?: number;
  technicalFileTitleLetterSpacing?: number;
  technicalFileTitleBold?: boolean;
  technicalFileTitleUnderline?: boolean;
  technicalFileClientInfoPosition?: "left" | "center" | "right";
  technicalFileClientLabelText?: string;
  technicalFileClientLabelFontFamily?: "HELVETICA" | "TIMES_ROMAN" | "COURIER" | "ARIAL";
  technicalFileClientLabelFontSize?: number;
  technicalFileClientLabelTextColor?: string;
  technicalFileClientLabelLineSpacing?: number;
  technicalFileClientLabelLetterSpacing?: number;
  technicalFileClientLabelBold?: boolean;
  technicalFileClientLabelUnderline?: boolean;
  technicalFileClientValueFontFamily?: "HELVETICA" | "TIMES_ROMAN" | "COURIER" | "ARIAL";
  technicalFileClientValueFontSize?: number;
  technicalFileClientValueTextColor?: string;
  technicalFileClientValueLineSpacing?: number;
  technicalFileClientValueLetterSpacing?: number;
  technicalFileClientValueBold?: boolean;
  technicalFileClientValueUnderline?: boolean;
  technicalFileDatePosition?: "left" | "center" | "right";
  technicalFileLocationDateLabelText?: string;
  technicalFileDateFontFamily?: "HELVETICA" | "TIMES_ROMAN" | "COURIER" | "ARIAL";
  technicalFileDateFontSize?: number;
  technicalFileDateTextColor?: string;
  technicalFileDateLineSpacing?: number;
  technicalFileDateLetterSpacing?: number;
  technicalFileDateBold?: boolean;
  technicalFileDateUnderline?: boolean;

  // Signature settings
  technicalFileSignatureCount?: number;
  technicalFileSignaturePosition?: "right" | "left" | "middle";
  technicalFileSignatureLeftLabelText?: string;
  technicalFileSignatureRightLabelText?: string;
  technicalFileSignatureLineWidth?: number;
  technicalFileSavedSignatureLabels?: string;
  technicalFileIncludeLeftSignature?: boolean;
  technicalFileLeftSignatureOffsetX?: number;
  technicalFileLeftSignatureOffsetY?: number;
  technicalFileIncludeRightSignature?: boolean;
  technicalFileRightSignatureOffsetX?: number;
  technicalFileRightSignatureOffsetY?: number;

  // Margins
  technicalFilePageBorderMargin?: number;
  technicalFileHeaderSectionMargin?: number;
  technicalFileClientInfoMargin?: number;
  technicalFileDateMargin?: number;
  technicalFileSignatureSectionMargin?: number;
  technicalFilePageNumberMargin?: number;

  // Page number settings
  technicalFilePageNumberFontFamily?: "HELVETICA" | "TIMES_ROMAN" | "COURIER" | "ARIAL";
  technicalFilePageNumberFontSize?: number;
  technicalFilePageNumberTextColor?: string;
  technicalFilePageNumberPosition?: "left" | "center" | "right";
  technicalFilePageNumberOffsetX?: number;
  technicalFilePageNumberOffsetY?: number;

  // QR Code settings
  technicalFileIncludeQrCode?: boolean;
  technicalFileQrCodeSize?: number;
  technicalFileQrCodeOffsetX?: number;
  technicalFileQrCodeOffsetY?: number;

  // Technical File currency and language
  technicalFileCurrency?: string;
  technicalFileLanguage?: string;
  
  // Title for technical file
  technicalFileTitle?: string;
  
  // Production Line & Notes Settings
  technicalFileProductionLineName?: string;
  technicalFileProductionLineDescription?: string;
  technicalFileNotes?: string;
  technicalFileIncludeProductionLine?: boolean;
  
  [key: string]: any;
}

export default function TechnicalFileSettingsSection() {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const [config, setConfig] = useState<PDFConfiguration | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [machineModels, setMachineModels] = useState<MachineModel[]>([]);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [logoBase64, setLogoBase64] = useState<string>("");
  const [selectedCurrency, setSelectedCurrency] = useState<string>("DZD");
  const [selectedLanguage, setSelectedLanguage] = useState<string>("FR");
  const [exchangeRates, setExchangeRates] = useState<ExchangeRate[]>([]);
  const isCurrencyLanguageInitialized = useRef(false);
  const [qrCodeSettings, setQrCodeSettings] = useState<QRCodeConfig>(defaultQRCodeConfig);
  const [testVerificationToken, setTestVerificationToken] = useState<string>("");
  const [qrCodePreviewUrl, setQrCodePreviewUrl] = useState<string>("");
  const [qrCodeImageUrl, setQrCodeImageUrl] = useState<string>("");

  const defaultSignatureLabels = [
    { id: 'manager', key: 'manager', translations: { en: 'Manager', fr: 'Gérant', ar: 'المدير' } },
    { id: 'director', key: 'director', translations: { en: 'Director', fr: 'Directeur', ar: 'المدير العام' } },
    { id: 'client', key: 'client', translations: { en: 'Client', fr: 'Client', ar: 'العميل' } },
    { id: 'representer', key: 'representer', translations: { en: 'Representative', fr: 'Représentant', ar: 'الممثل' } },
  ];

  const getSavedSignatureLabels = () => {
    if (!config?.technicalFileSavedSignatureLabels) return defaultSignatureLabels;
    try {
      return JSON.parse(config.technicalFileSavedSignatureLabels);
    } catch {
      return defaultSignatureLabels;
    }
  };

  const savedSignatureLabels = getSavedSignatureLabels();

  useEffect(() => {
    loadData();
    loadExchangeRates();
  }, []);

  useEffect(() => {
    if (company?.activeLogoId && company.logos) {
      const activeLogo = company.logos.find(logo => logo.isActive || logo.id === company.activeLogoId);
      if (activeLogo?.url) fetchLogoAsBase64(activeLogo.url);
    }
  }, [company?.activeLogoId, company?.logos]);

  useEffect(() => {
    const loadQrCodeData = async () => {
      try {
        const qrSettingsRes = await fetch('/api/qr/settings');
        if (qrSettingsRes.ok) {
          const qrSettingsData = await qrSettingsRes.json();
          if (qrSettingsData.success && qrSettingsData.data) {
            setQrCodeSettings(qrSettingsData.data);
          }
        }
        const tokensRes = await fetch('/api/qr/tokens?limit=1&search=test');
        if (tokensRes.ok) {
          const tokensData = await tokensRes.json();
          if (tokensData.success && tokensData.data && tokensData.data.length > 0) {
            setTestVerificationToken(tokensData.data[0].token);
          }
        }
      } catch (error) {
        console.error('Error loading QR code data:', error);
      }
    };
    loadQrCodeData();
  }, []);

  useEffect(() => {
    if (config && !isCurrencyLanguageInitialized.current) {
      setSelectedCurrency(config.technicalFileCurrency || "DZD");
      setSelectedLanguage(config.technicalFileLanguage || "FR");
      isCurrencyLanguageInitialized.current = true;
    }
  }, [config]);

  useEffect(() => {
    if (config?.technicalFileIncludeQrCode && company && customers.length > 0) {
      generateQrCodePreview();
    }
  }, [config?.technicalFileIncludeQrCode, company, customers, machineModels, testVerificationToken, qrCodeSettings]);

  const fetchLogoAsBase64 = async (url: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const arrayBuffer = await blob.arrayBuffer();
      const base64 = utilArrayBufferToBase64(arrayBuffer);
      const mimeType = blob.type.split('/')[1] || 'png';
      setLogoBase64(`data:image/${mimeType};base64,${base64}`);
    } catch (error) {
      console.error("Error fetching logo:", error);
    }
  };

  const generateQrCodePreview = async () => {
    if (!config || !company || !customers.length) return;
    try {
      const result = await getQrCodeDataUrls(config, company, customers, machineModels, testVerificationToken, qrCodeSettings);
      if (result) {
        setQrCodePreviewUrl(result.qrUrl);
        setQrCodeImageUrl(result.placeholderQrUrl);
      }
    } catch (error) {
      console.error('Error generating QR code preview:', error);
    }
  };

  const handleCopyTestToken = () => {
    if (!testVerificationToken) return;
    navigator.clipboard.writeText(testVerificationToken).then(() => {
      toast.success(t("copied", "Copied"));
    }).catch(() => {
      toast.error(t("failedToCopy", "Failed to copy"));
    });
  };

  const handleDownloadQrCode = () => {
    if (!qrCodePreviewUrl) {
      toast.error("No QR code to download");
      return;
    }
    const link = document.createElement('a');
    link.href = qrCodePreviewUrl;
    link.download = `technical-file-qr-${Date.now()}.png`;
    link.click();
    toast.success("QR code downloaded");
  };

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [companyRes, customersRes, modelsRes, configRes] = await Promise.all([
        fetch("/api/company"),
        fetch("/api/customers"),
        fetch("/api/machines/models"),
        fetch("/api/pdf-configuration")
      ]);
      if (companyRes.ok) setCompany(await companyRes.json());
      if (customersRes.ok) setCustomers(await customersRes.json());
      if (modelsRes.ok) setMachineModels(await modelsRes.json());
      if (configRes.ok) setConfig(await configRes.json());
    } catch (error) {
      console.error("Error loading data:", error);
      toast.error(t("pdfSettingsLoadError", "Failed to load configuration"));
    } finally {
      setIsLoading(false);
    }
  };

  const loadExchangeRates = async () => {
    try {
      const ratesRes = await fetch("/api/exchange-rates");
      if (ratesRes.ok) setExchangeRates(await ratesRes.json());
    } catch (error) {
      console.error("Error loading exchange rates:", error);
    }
  };

  const labelsFr = {
    telephone: t("telephone", "Telephone"),
    fax: t("fax", "Fax"),
    address: t("address", "Address"),
    email: t("email", "Email"),
    rcn: t("rcn", "Trade Register Number (RC)"),
    nif: t("nif", "Tax Identification Number (NIF)"),
    nis: t("nis", "Statistical Number (NIS)"),
    rib: t("rib", "Bank Account Number (RIB)"),
    bankName: t("bankAgency", "Bank Agency"),
    capitalSocial: t("capitalSocial", "Capital Social"),
  };

  const labelsAr = {
    telephone: "الهاتف",
    fax: "فاكس",
    address: "العنوان",
    email: "البريد الإلكتروني",
    rcn: "رقم السجل التجاري",
    nif: "الرقم الجبائي",
    nis: "الرقم الإحصائي",
    rib: "رقم الحساب البنكي",
    bankName: "الوكالة البنكية",
    capitalSocial: "رأس المال",
  };

  const technicalFileTranslations = {
    FR: {
      client: "Client",
      noClient: "Aucun client disponible",
      address: "Adresse",
      phone: "Tél",
      email: "Email",
      datePrefix: "M'sila le",
      technicalFileTitle: "Fiche Technique",
      productionLine: "Ligne de Production",
      models: "Modèles",
      notes: "Notes et Directives",
      signature: { manager: "Gérant", client: "Client" }
    },
    EN: {
      client: "Client",
      noClient: "No client available",
      address: "Address",
      phone: "Tel",
      email: "Email",
      datePrefix: "M'sila,",
      technicalFileTitle: "Technical File",
      productionLine: "Production Line",
      models: "Models",
      notes: "Notes & Guidelines",
      signature: { manager: "Manager", client: "Client" }
    },
    AR: {
      client: "العميل",
      noClient: "لا يوجد عميل متاح",
      address: "العنوان",
      phone: "الهاتف",
      email: "البريد الإلكتروني",
      datePrefix: "مسيلة،",
      technicalFileTitle: "الملف الفني",
      productionLine: "خط الإنتاج",
      models: "النماذج",
      notes: "ملاحظات وإرشادات",
      signature: { manager: "المدير", client: "العميل" }
    }
  };

  const preparePreviewData = () => ({
    config: config!,
    company: company!,
    customers,
    machineModels,
    selectedLanguage,
    selectedCurrency,
    exchangeRates,
    logoBase64,
    qrCodeImageUrl,
    technicalFileTranslations,
    labelsFr,
    labelsAr
  });

  const handleSave = async () => {
    if (!config) return;
    try {
      setIsSaving(true);
      const configToSave = {
        ...config,
        technicalFileCurrency: selectedCurrency,
        technicalFileLanguage: selectedLanguage,
      };
      const response = await fetch("/api/pdf-configuration", {
        method: config.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(configToSave),
      });
      if (response.ok) {
        const savedConfig = await response.json();
        setConfig(savedConfig);
        toast.success(t("pdfSettingsSaveSuccess", "Configuration saved successfully"));
      } else {
        toast.error("Failed to save configuration");
      }
    } catch (error) {
      console.error("Error saving configuration:", error);
      toast.error(t("pdfSettingsSaveError", "Failed to save configuration"));
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!config || !company) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        {t("pdfSettingsNoConfig", "No configuration found")}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{t("pdfSettingsTechnicalFile", "Technical File")}</CardTitle>
              <CardDescription>{t("pdfSettingsTechnicalFileDescription", "Configure technical file-specific PDF settings")}</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setIsPreviewOpen(true)}>
                <Eye className="h-4 w-4 mr-2" />
                {t("pdfSettingsPreview", "Preview")}
              </Button>
              <Button onClick={handleSave} disabled={isSaving}>
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    {t("commonSaving", "Saving...")}
                  </>
                ) : (
                  <span>SAVE</span>
                )}
              </Button>
              <div className="flex items-center gap-2">
                <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
                  <SelectTrigger className="w-[120px]">
                    <SelectValue placeholder="Language" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FR">Français</SelectItem>
                    <SelectItem value="EN">English</SelectItem>
                    <SelectItem value="AR">العربية</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={selectedCurrency} onValueChange={setSelectedCurrency}>
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="Currency" />
                  </SelectTrigger>
                  <SelectContent>
                    {CURRENCIES.map((curr) => (
                      <SelectItem key={curr.value} value={curr.value}>{curr.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-sm text-muted-foreground mb-4">
            The technical file uses global PDF header. Configure header settings in Global Header tab.
          </p>

          {/* Top Body Part Settings */}
          <div className="space-y-4 pb-6 border-b">
            <h3 className="text-lg font-semibold mb-4">1. Top Body Part Settings</h3>

            {/* Title Text */}
            <div className="mb-4">
              <Label htmlFor="technical-file-title-text">Title Text</Label>
              <Input
                id="technical-file-title-text"
                value={config.technicalFileTitle || "Technical File"}
                onChange={(e) => setConfig({ ...config, technicalFileTitle: e.target.value })}
                placeholder="Enter title text"
              />
            </div>

            {/* Writing Direction */}
            <div>
              <Label htmlFor="technical-file-top-body-direction">Writing Direction</Label>
              <Select
                id="technical-file-top-body-direction"
                value={config.technicalFileTopBodyDirection || "LTR"}
                onValueChange={(value: any) => setConfig({ ...config, technicalFileTopBodyDirection: value })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="LTR">Left to Right (LTR)</SelectItem>
                  <SelectItem value="RTL">Right to Left (RTL)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Title Font Settings */}
            <div className="space-y-4 pt-4">
              <h4 className="font-medium">Title Font Settings</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="technical-file-title-position">Position</Label>
                  <Select
                    id="technical-file-title-position"
                    value={config.technicalFileTitlePosition || "center"}
                    onValueChange={(value: any) => setConfig({ ...config, technicalFileTitlePosition: value })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="left">Left</SelectItem>
                      <SelectItem value="center">Center</SelectItem>
                      <SelectItem value="right">Right</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="technical-file-title-font-family">Font Family</Label>
                  <Select
                    id="technical-file-title-font-family"
                    value={config.technicalFileTitleFontFamily || "HELVETICA"}
                    onValueChange={(value: any) => setConfig({ ...config, technicalFileTitleFontFamily: value })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="HELVETICA">Helvetica</SelectItem>
                      <SelectItem value="TIMES_ROMAN">Times Roman</SelectItem>
                      <SelectItem value="COURIER">Courier</SelectItem>
                      <SelectItem value="ARIAL">Arial</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="technical-file-title-font-size">Font Size (px)</Label>
                  <Input id="technical-file-title-font-size" type="number" min="8" max="72" value={config.technicalFileTitleFontSize || 16} onChange={(e) => setConfig({ ...config, technicalFileTitleFontSize: parseInt(e.target.value) || 16 })} />
                </div>
                <div>
                  <Label htmlFor="technical-file-title-text-color">Color</Label>
                  <Input id="technical-file-title-text-color" type="color" value={config.technicalFileTitleTextColor || "#000000"} onChange={(e) => setConfig({ ...config, technicalFileTitleTextColor: e.target.value })} />
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox id="technical-file-title-bold" checked={config.technicalFileTitleBold || false} onCheckedChange={(checked) => setConfig({ ...config, technicalFileTitleBold: checked })} />
                  <Label htmlFor="technical-file-title-bold" className="cursor-pointer">Bold</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox id="technical-file-title-underline" checked={config.technicalFileTitleUnderline || false} onCheckedChange={(checked) => setConfig({ ...config, technicalFileTitleUnderline: checked })} />
                  <Label htmlFor="technical-file-title-underline" className="cursor-pointer">Underline</Label>
                </div>
              </div>
            </div>

            {/* Customer Settings */}
            <div className="space-y-4 pt-4">
              <h4 className="font-medium">Customer Info Settings</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="technical-file-client-info-position">Position</Label>
                  <Select
                    id="technical-file-client-info-position"
                    value={config.technicalFileClientInfoPosition || "left"}
                    onValueChange={(value: any) => setConfig({ ...config, technicalFileClientInfoPosition: value })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="left">Left</SelectItem>
                      <SelectItem value="center">Center</SelectItem>
                      <SelectItem value="right">Right</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Label Settings */}
              <div className="border-t pt-4">
                <h5 className="font-medium mb-3">Label Settings</h5>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="technical-file-client-label-font-family">Font Family</Label>
                    <Select id="technical-file-client-label-font-family" value={config.technicalFileClientLabelFontFamily || "HELVETICA"} onValueChange={(value: any) => setConfig({ ...config, technicalFileClientLabelFontFamily: value })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="HELVETICA">Helvetica</SelectItem>
                        <SelectItem value="TIMES_ROMAN">Times Roman</SelectItem>
                        <SelectItem value="COURIER">Courier</SelectItem>
                        <SelectItem value="ARIAL">Arial</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="technical-file-client-label-font-size">Font Size (px)</Label>
                    <Input id="technical-file-client-label-font-size" type="number" min="8" max="72" value={config.technicalFileClientLabelFontSize || 12} onChange={(e) => setConfig({ ...config, technicalFileClientLabelFontSize: parseInt(e.target.value) || 12 })} />
                  </div>
                  <div>
                    <Label htmlFor="technical-file-client-label-text-color">Color</Label>
                    <Input id="technical-file-client-label-text-color" type="color" value={config.technicalFileClientLabelTextColor || "#000000"} onChange={(e) => setConfig({ ...config, technicalFileClientLabelTextColor: e.target.value })} />
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="technical-file-client-label-bold" checked={config.technicalFileClientLabelBold || false} onCheckedChange={(checked) => setConfig({ ...config, technicalFileClientLabelBold: checked })} />
                    <Label htmlFor="technical-file-client-label-bold" className="cursor-pointer">Bold</Label>
                  </div>
                </div>
              </div>

              {/* Value Settings */}
              <div className="border-t pt-4">
                <h5 className="font-medium mb-3">Value Settings</h5>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="technical-file-client-value-font-family">Font Family</Label>
                    <Select id="technical-file-client-value-font-family" value={config.technicalFileClientValueFontFamily || "HELVETICA"} onValueChange={(value: any) => setConfig({ ...config, technicalFileClientValueFontFamily: value })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="HELVETICA">Helvetica</SelectItem>
                        <SelectItem value="TIMES_ROMAN">Times Roman</SelectItem>
                        <SelectItem value="COURIER">Courier</SelectItem>
                        <SelectItem value="ARIAL">Arial</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="technical-file-client-value-font-size">Font Size (px)</Label>
                    <Input id="technical-file-client-value-font-size" type="number" min="8" max="72" value={config.technicalFileClientValueFontSize || 12} onChange={(e) => setConfig({ ...config, technicalFileClientValueFontSize: parseInt(e.target.value) || 12 })} />
                  </div>
                  <div>
                    <Label htmlFor="technical-file-client-value-text-color">Color</Label>
                    <Input id="technical-file-client-value-text-color" type="color" value={config.technicalFileClientValueTextColor || "#000000"} onChange={(e) => setConfig({ ...config, technicalFileClientValueTextColor: e.target.value })} />
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="technical-file-client-value-bold" checked={config.technicalFileClientValueBold || false} onCheckedChange={(checked) => setConfig({ ...config, technicalFileClientValueBold: checked })} />
                    <Label htmlFor="technical-file-client-value-bold" className="cursor-pointer">Bold</Label>
                  </div>
                </div>
              </div>
            </div>

            {/* Date Settings */}
            <div className="space-y-4 pt-4">
              <h4 className="font-medium">Date/Location Settings</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="technical-file-date-position">Position</Label>
                  <Select id="technical-file-date-position" value={config.technicalFileDatePosition || "left"} onValueChange={(value: any) => setConfig({ ...config, technicalFileDatePosition: value })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="left">Left</SelectItem>
                      <SelectItem value="center">Center</SelectItem>
                      <SelectItem value="right">Right</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="technical-file-client-label-text">Label Text</Label>
                  <Input id="technical-file-client-label-text" value={config.technicalFileLocationDateLabelText || "M'sila le"} onChange={(e) => setConfig({ ...config, technicalFileLocationDateLabelText: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="technical-file-date-font-family">Font Family</Label>
                  <Select id="technical-file-date-font-family" value={config.technicalFileDateFontFamily || "HELVETICA"} onValueChange={(value: any) => setConfig({ ...config, technicalFileDateFontFamily: value })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="HELVETICA">Helvetica</SelectItem>
                      <SelectItem value="TIMES_ROMAN">Times Roman</SelectItem>
                      <SelectItem value="COURIER">Courier</SelectItem>
                      <SelectItem value="ARIAL">Arial</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="technical-file-date-font-size">Font Size (px)</Label>
                  <Input id="technical-file-date-font-size" type="number" min="8" max="72" value={config.technicalFileDateFontSize || 12} onChange={(e) => setConfig({ ...config, technicalFileDateFontSize: parseInt(e.target.value) || 12 })} />
                </div>
                <div>
                  <Label htmlFor="technical-file-date-text-color">Color</Label>
                  <Input id="technical-file-date-text-color" type="color" value={config.technicalFileDateTextColor || "#000000"} onChange={(e) => setConfig({ ...config, technicalFileDateTextColor: e.target.value })} />
                </div>
              </div>
            </div>
          </div>

          {/* Production Line & Notes Settings */}
          <div className="space-y-4 pb-6 border-b">
            <h3 className="text-lg font-semibold mb-4">2. Production Line & Notes Settings</h3>

            <div className="flex items-center space-x-2 mb-4">
              <Checkbox 
                id="include-production-line" 
                checked={config.technicalFileIncludeProductionLine !== false} 
                onCheckedChange={(checked) => setConfig({ ...config, technicalFileIncludeProductionLine: checked })} 
              />
              <Label htmlFor="include-production-line" className="cursor-pointer">Include Production Line Section</Label>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <div>
                <Label htmlFor="production-line-name">Production Line Name</Label>
                <Input 
                  id="production-line-name" 
                  value={config.technicalFileProductionLineName || ""} 
                  onChange={(e) => setConfig({ ...config, technicalFileProductionLineName: e.target.value })} 
                  placeholder="e.g., Matériaux à traiter / Materials to Process"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Use "Matériaux à traiter:" or "Materials to Process" for a materials section header
                </p>
              </div>
              <div>
                <Label htmlFor="production-line-description">Production Line Description</Label>
                <textarea
                  id="production-line-description"
                  value={config.technicalFileProductionLineDescription || ""}
                  onChange={(e) => setConfig({ ...config, technicalFileProductionLineDescription: e.target.value })}
                  placeholder="e.g., Bouteilles PET et PEHD, film PELD, PVC, PP et PS en vrac. Le matériel ne doit pas contenir de métaux."
                  rows={3}
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>
              <div>
                <Label htmlFor="technical-file-notes">Notes & Guidelines</Label>
                <textarea
                  id="technical-file-notes"
                  value={config.technicalFileNotes || ""}
                  onChange={(e) => setConfig({ ...config, technicalFileNotes: e.target.value })}
                  placeholder="Enter notes and guidelines for the technical file..."
                  rows={5}
                  className="flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>
            </div>
          </div>

          {/* Signature Settings */}
          <div className="space-y-4 pb-6 border-b">
            <h3 className="text-lg font-semibold mb-4">3. Signature Settings</h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="technical-file-signature-count">Signature Count</Label>
                <Select id="technical-file-signature-count" value={String(config.technicalFileSignatureCount || 2)} onValueChange={(value) => setConfig({ ...config, technicalFileSignatureCount: parseInt(value) })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 Signature</SelectItem>
                    <SelectItem value="2">2 Signatures</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="technical-file-signature-position">Position (for 1 signature)</Label>
                <Select id="technical-file-signature-position" value={config.technicalFileSignaturePosition || "right"} onValueChange={(value: any) => setConfig({ ...config, technicalFileSignaturePosition: value })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="left">Left</SelectItem>
                    <SelectItem value="middle">Middle</SelectItem>
                    <SelectItem value="right">Right</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="technical-file-signature-left-label">Left Label</Label>
                <Input id="technical-file-signature-left-label" value={config.technicalFileSignatureLeftLabelText || "Manager"} onChange={(e) => setConfig({ ...config, technicalFileSignatureLeftLabelText: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="technical-file-signature-right-label">Right Label</Label>
                <Input id="technical-file-signature-right-label" value={config.technicalFileSignatureRightLabelText || "Client"} onChange={(e) => setConfig({ ...config, technicalFileSignatureRightLabelText: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="technical-file-signature-line-width">Line Width (px)</Label>
                <Input id="technical-file-signature-line-width" type="number" min="50" max="300" value={config.technicalFileSignatureLineWidth || 150} onChange={(e) => setConfig({ ...config, technicalFileSignatureLineWidth: parseInt(e.target.value) || 150 })} />
              </div>
            </div>

            <div className="flex gap-4 pt-2">
              <div className="flex items-center space-x-2">
                <Checkbox id="technical-file-include-left-signature" checked={config.technicalFileIncludeLeftSignature !== false} onCheckedChange={(checked) => setConfig({ ...config, technicalFileIncludeLeftSignature: checked })} />
                <Label htmlFor="technical-file-include-left-signature" className="cursor-pointer">Include Left Signature</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox id="technical-file-include-right-signature" checked={config.technicalFileIncludeRightSignature !== false} onCheckedChange={(checked) => setConfig({ ...config, technicalFileIncludeRightSignature: checked })} />
                <Label htmlFor="technical-file-include-right-signature" className="cursor-pointer">Include Right Signature</Label>
              </div>
            </div>
          </div>

          {/* QR Code Settings */}
          <div className="space-y-4 pb-6 border-b">
            <h3 className="text-lg font-semibold mb-4">4. QR Code Settings</h3>

            <div className="flex items-center space-x-2 mb-4">
              <Checkbox id="include-qr-code" checked={config.technicalFileIncludeQrCode || false} onCheckedChange={(checked) => setConfig({ ...config, technicalFileIncludeQrCode: checked })} />
              <Label htmlFor="include-qr-code" className="cursor-pointer">Include QR Code</Label>
            </div>

            {config.technicalFileIncludeQrCode && (
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="qr-code-size">Size (px)</Label>
                  <Input id="qr-code-size" type="number" min="30" max="200" value={config.technicalFileQrCodeSize || 50} onChange={(e) => setConfig({ ...config, technicalFileQrCodeSize: parseInt(e.target.value) || 50 })} />
                </div>
                <div>
                  <Label htmlFor="qr-code-offset-x">Offset X (px)</Label>
                  <Input id="qr-code-offset-x" type="number" value={config.technicalFileQrCodeOffsetX || 0} onChange={(e) => setConfig({ ...config, technicalFileQrCodeOffsetX: parseInt(e.target.value) || 0 })} />
                </div>
                <div>
                  <Label htmlFor="qr-code-offset-y">Offset Y (px)</Label>
                  <Input id="qr-code-offset-y" type="number" value={config.technicalFileQrCodeOffsetY || 0} onChange={(e) => setConfig({ ...config, technicalFileQrCodeOffsetY: parseInt(e.target.value) || 0 })} />
                </div>
              </div>
            )}

            {config.technicalFileIncludeQrCode && qrCodePreviewUrl && (
              <div className="mt-4 flex items-center gap-4">
                <div className="border p-2 rounded">
                  <img src={qrCodePreviewUrl} alt="QR Code Preview" className="w-24 h-24" />
                </div>
                <div className="space-y-2">
                  <Button variant="outline" size="sm" onClick={handleCopyTestToken}>
                    <Copy className="h-4 w-4 mr-2" />
                    Copy Token
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleDownloadQrCode}>
                    <Download className="h-4 w-4 mr-2" />
                    Download QR
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Page Number Settings */}
          <div className="space-y-4 pb-6 border-b">
            <h3 className="text-lg font-semibold mb-4">5. Page Number Settings</h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="technical-file-page-number-position">Position</Label>
                <Select id="technical-file-page-number-position" value={config.technicalFilePageNumberPosition || "center"} onValueChange={(value: any) => setConfig({ ...config, technicalFilePageNumberPosition: value })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="left">Left</SelectItem>
                    <SelectItem value="center">Center</SelectItem>
                    <SelectItem value="right">Right</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="technical-file-page-number-font-family">Font Family</Label>
                <Select id="technical-file-page-number-font-family" value={config.technicalFilePageNumberFontFamily || "HELVETICA"} onValueChange={(value: any) => setConfig({ ...config, technicalFilePageNumberFontFamily: value })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="HELVETICA">Helvetica</SelectItem>
                    <SelectItem value="TIMES_ROMAN">Times Roman</SelectItem>
                    <SelectItem value="COURIER">Courier</SelectItem>
                    <SelectItem value="ARIAL">Arial</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="technical-file-page-number-font-size">Font Size (px)</Label>
                <Input id="technical-file-page-number-font-size" type="number" min="8" max="24" value={config.technicalFilePageNumberFontSize || 10} onChange={(e) => setConfig({ ...config, technicalFilePageNumberFontSize: parseInt(e.target.value) || 10 })} />
              </div>
              <div>
                <Label htmlFor="technical-file-page-number-text-color">Color</Label>
                <Input id="technical-file-page-number-text-color" type="color" value={config.technicalFilePageNumberTextColor || "#666"} onChange={(e) => setConfig({ ...config, technicalFilePageNumberTextColor: e.target.value })} />
              </div>
            </div>
          </div>

          {/* Margin Settings */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold mb-4">6. Margin Settings</h3>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="page-border-margin">Page Border Margin (px)</Label>
                <Input id="page-border-margin" type="number" min="0" max="100" value={config.technicalFilePageBorderMargin || 20} onChange={(e) => setConfig({ ...config, technicalFilePageBorderMargin: parseInt(e.target.value) || 20 })} />
              </div>
              <div>
                <Label htmlFor="header-section-margin">Header Section Margin (px)</Label>
                <Input id="header-section-margin" type="number" min="0" max="100" value={config.technicalFileHeaderSectionMargin || 10} onChange={(e) => setConfig({ ...config, technicalFileHeaderSectionMargin: parseInt(e.target.value) || 10 })} />
              </div>
              <div>
                <Label htmlFor="facture-number-margin">Title Margin (px)</Label>
                <Input id="facture-number-margin" type="number" min="0" max="100" value={config.technicalFileHeaderSectionMargin || 15} onChange={(e) => setConfig({ ...config, technicalFileHeaderSectionMargin: parseInt(e.target.value) || 15 })} />
              </div>
              <div>
                <Label htmlFor="client-info-margin">Client Info Margin (px)</Label>
                <Input id="client-info-margin" type="number" min="0" max="100" value={config.technicalFileClientInfoMargin || 10} onChange={(e) => setConfig({ ...config, technicalFileClientInfoMargin: parseInt(e.target.value) || 10 })} />
              </div>
              <div>
                <Label htmlFor="date-margin">Date Margin (px)</Label>
                <Input id="date-margin" type="number" min="0" max="100" value={config.technicalFileDateMargin || 10} onChange={(e) => setConfig({ ...config, technicalFileDateMargin: parseInt(e.target.value) || 10 })} />
              </div>
              <div>
                <Label htmlFor="signature-section-margin">Signature Section Margin (px)</Label>
                <Input id="signature-section-margin" type="number" min="0" max="100" value={config.technicalFileSignatureSectionMargin || 15} onChange={(e) => setConfig({ ...config, technicalFileSignatureSectionMargin: parseInt(e.target.value) || 15 })} />
              </div>
              <div>
                <Label htmlFor="page-number-margin">Page Number Margin (px)</Label>
                <Input id="page-number-margin" type="number" min="0" max="100" value={config.technicalFilePageNumberMargin || 10} onChange={(e) => setConfig({ ...config, technicalFilePageNumberMargin: parseInt(e.target.value) || 10 })} />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <TechnicalFilePreviewDialog
        open={isPreviewOpen}
        onOpenChange={setIsPreviewOpen}
        previewData={{
          config: config as UtilPDFConfiguration,
          company: company as UtilCompany,
          customer: customers[0] as UtilCustomer,
          machineModels: machineModels as UtilMachineModel[],
          selectedLanguage,
          selectedCurrency,
          exchangeRates,
          logoBase64,
          qrCodeImageUrl,
        }}
      />
    </div>
  );
}
