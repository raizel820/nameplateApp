"use client";

import { useState, useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Printer, RefreshCw, Minus, Plus, Loader2, Languages } from "lucide-react";
import { toast } from "sonner";
import { printHTMLWithIframe, printIframeContent } from "@/lib/printUtils";
import {
  generatePreviewHTML,
  type Company as UtilCompany,
  type Customer as UtilCustomer,
  type MachineModel as UtilMachineModel,
  type PDFConfiguration as UtilPDFConfiguration,
} from "@/lib/technicalFilePreviewUtils";
import type { ExchangeRate } from "@/lib/currencyUtils";

export interface TechnicalFilePreviewData {
  config: UtilPDFConfiguration;
  company: UtilCompany;
  customer: UtilCustomer;
  machineModels: UtilMachineModel[];
  selectedLanguage: string;
  selectedCurrency: string;
  exchangeRates: ExchangeRate[];
  logoBase64?: string;
  qrCodeImageUrl?: string;
  activityProfile?: {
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
  };
  snapshotCompany?: string;
  snapshotCustomer?: string;
  snapshotPdfConfig?: string;
  snapshotModels?: string[];
  verificationToken?: string;
}

interface TranslationLabels {
  telephone: string;
  fax: string;
  address: string;
  email: string;
  rcn: string;
  nif: string;
  nis: string;
  rib: string;
  bankName: string;
  capitalSocial: string;
}

interface TechnicalFileTranslations {
  client: string;
  noClient: string;
  address: string;
  phone: string;
  email: string;
  datePrefix: string;
  technicalFileTitle: string;
  productionLine: string;
  models: string;
  notes: string;
  signature: { manager: string; client: string };
}

interface TechnicalFilePreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  previewData: TechnicalFilePreviewData | null;
  config?: UtilPDFConfiguration | null;
  onConfigChange?: (config: UtilPDFConfiguration) => void;
  showSettingsSidebar?: boolean;
}

const defaultLabelsFr: TranslationLabels = {
  telephone: "Téléphone",
  fax: "Fax",
  address: "Adresse",
  email: "Email",
  rcn: "RCN",
  nif: "NIF",
  nis: "NIS",
  rib: "RIB",
  bankName: "Banque",
  capitalSocial: "Capital Social",
};

const defaultLabelsAr: TranslationLabels = {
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

const defaultTechnicalFileTranslations: Record<string, TechnicalFileTranslations> = {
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

export default function TechnicalFilePreviewDialog({
  open,
  onOpenChange,
  previewData,
  config,
  onConfigChange,
  showSettingsSidebar = false,
}: TechnicalFilePreviewDialogProps) {
  const { theme } = useTheme();
  const previewRef = useRef<HTMLIFrameElement>(null);
  const [isIframeLoaded, setIsIframeLoaded] = useState(false);
  const [previewZoom, setPreviewZoom] = useState(100);
  const [previewWidth, setPreviewWidth] = useState(252);
  const [previewDialogBackgroundColor, setPreviewDialogBackgroundColor] = useState("transparent");
  const [selectedLanguage, setSelectedLanguage] = useState<string>("FR");
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    if (!config) return;
    try {
      setIsSaving(true);
      const response = await fetch("/api/pdf-configuration", {
        method: config.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      if (response.ok) {
        const savedConfig = await response.json();
        if (onConfigChange) onConfigChange(savedConfig);
        toast.success("Configuration saved successfully");
      } else {
        toast.error("Failed to save configuration");
      }
    } catch (error) {
      console.error("Error saving configuration:", error);
      toast.error("Failed to save configuration");
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    if (!open) setIsIframeLoaded(false);
  }, [open]);

  useEffect(() => {
    if (previewData?.selectedLanguage) setSelectedLanguage(previewData.selectedLanguage);
  }, [previewData?.selectedLanguage, open]);

  const getPreviewHTML = (): string => {
    if (!previewData) return "";
    const langKey = selectedLanguage.toUpperCase();
    return generatePreviewHTML({
      config: (config || previewData.config) as UtilPDFConfiguration,
      company: previewData.company,
      customers: [previewData.customer],
      machineModels: previewData.machineModels,
      selectedLanguage: langKey,
      selectedCurrency: previewData.selectedCurrency,
      exchangeRates: previewData.exchangeRates,
      logoBase64: previewData.logoBase64 || "",
      qrCodeImageUrl: previewData.qrCodeImageUrl || "",
      technicalFileTranslations: defaultTechnicalFileTranslations,
      labelsFr: defaultLabelsFr,
      labelsAr: defaultLabelsAr,
      activityProfile: previewData.activityProfile,
    });
  };

  const handlePrint = async () => {
    try {
      const html = getPreviewHTML();
      await printHTMLWithIframe(html.replace('margin: 0 auto 20px auto;', 'margin: 0 auto 0 auto;'));
    } catch (error) {
      console.error("Error printing:", error);
    }
  };

  const handlePrintPreview = () => {
    const iframe = previewRef.current;
    const success = printIframeContent(iframe, isIframeLoaded);
    if (!success) console.error("Failed to print preview");
  };

  const handleZoomIn = () => setPreviewZoom((prev) => Math.min(prev + 10, 200));
  const handleZoomOut = () => setPreviewZoom((prev) => Math.max(prev - 10, 50));
  const handleIncreaseWidth = () => setPreviewWidth((prev) => Math.min(prev + 10, 350));
  const handleDecreaseWidth = () => setPreviewWidth((prev) => Math.max(prev - 10, 210));
  const handleResetPreview = () => {
    setPreviewZoom(100);
    setPreviewWidth(252);
    setPreviewDialogBackgroundColor("transparent");
  };

  const getSidebarStyle = () => ({
    backgroundColor: previewDialogBackgroundColor === 'transparent'
      ? (theme === 'dark' ? '#1a1a1a' : '#f5f5f5')
      : '#2a2a2a'
  });

  const getTextColor = () => ({
    color: previewDialogBackgroundColor === 'transparent'
      ? (theme === 'dark' ? 'white' : 'black')
      : 'white'
  });

  const getMutedTextColor = () => ({
    color: previewDialogBackgroundColor === 'transparent'
      ? (theme === 'dark' ? '#ccc' : '#333')
      : '#ccc'
  });

  const getBorderColor = () => ({
    borderColor: previewDialogBackgroundColor === 'transparent' ? '#ddd' : '#444'
  });

  const updateConfig = (key: string, value: any) => {
    if (config && onConfigChange) {
      onConfigChange({ ...config, [key]: value });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="overflow-hidden p-0"
        style={{
          width: '95%',
          maxWidth: '95%',
          height: '95vh',
          backgroundColor: previewDialogBackgroundColor === 'transparent'
            ? (theme === 'dark' ? 'black' : 'white')
            : previewDialogBackgroundColor,
          color: previewDialogBackgroundColor === 'transparent'
            ? (theme === 'dark' ? 'white' : 'black')
            : 'white'
        }}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Technical File Preview</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col h-full overflow-hidden">
          <div className="flex flex-1 overflow-hidden min-h-0">
            {/* Settings Sidebar */}
            {showSettingsSidebar && config && (
              <div className="w-80 border-r overflow-y-auto p-4 flex-shrink-0" style={getSidebarStyle()}>
                <h3 className="text-lg font-semibold mb-4 pb-2" style={{ ...getTextColor(), ...getSidebarStyle() }}>
                  Technical File Settings
                </h3>

                {/* Line Spacing Settings */}
                <div className="font-semibold text-xs uppercase tracking-wide mb-3 mt-4" style={getTextColor()}>
                  Line Spacing Settings
                </div>

                {/* Customer Section Line Spacing */}
                <div className="space-y-2 mb-4">
                  <div className="font-medium text-xs mb-2" style={getTextColor()}>Customer Section</div>
                  <div>
                    <label className="text-xs block mb-1" style={getMutedTextColor()}>Labels Line Spacing</label>
                    <input
                      type="number"
                      min="0"
                      max="3"
                      step="0.1"
                      className="w-full h-8 text-xs border rounded px-2"
                      style={getBorderColor()}
                      value={config.technicalFileClientLabelLineSpacing ?? 0.5}
                      onChange={(e) => updateConfig('technicalFileClientLabelLineSpacing', parseFloat(e.target.value) || 0.5)}
                    />
                  </div>
                  <div>
                    <label className="text-xs block mb-1" style={getMutedTextColor()}>Values Line Spacing</label>
                    <input
                      type="number"
                      min="0"
                      max="3"
                      step="0.1"
                      className="w-full h-8 text-xs border rounded px-2"
                      style={getBorderColor()}
                      value={config.technicalFileClientValueLineSpacing ?? 0.5}
                      onChange={(e) => updateConfig('technicalFileClientValueLineSpacing', parseFloat(e.target.value) || 0.5)}
                    />
                  </div>
                </div>

                {/* Save Button */}
                {onConfigChange && (
                  <Button
                    className="w-full mt-4 border-2 border-primary"
                    disabled={isSaving}
                    onClick={handleSave}
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      "Save Settings"
                    )}
                  </Button>
                )}
              </div>
            )}

            {/* Main Preview Area */}
            <div className="flex-1 flex flex-col overflow-hidden min-h-0">
              {/* Controls */}
              <div className="flex items-center justify-between gap-2 px-4 py-2 border-b" style={getBorderColor()}>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={handleZoomOut}>
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="text-sm w-12 text-center" style={getTextColor()}>{previewZoom}%</span>
                  <Button variant="outline" size="sm" onClick={handleZoomIn}>
                    <Plus className="h-4 w-4" />
                  </Button>
                  <div className="w-px h-6 bg-border mx-2" />
                  <Button variant="outline" size="sm" onClick={handleDecreaseWidth}>
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="text-sm w-16 text-center" style={getTextColor()}>{previewWidth}mm</span>
                  <Button variant="outline" size="sm" onClick={handleIncreaseWidth}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={handleResetPreview}>
                    <RefreshCw className="h-4 w-4 mr-1" />
                    Reset
                  </Button>
                  <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
                    <SelectTrigger className="w-[100px]">
                      <Languages className="h-4 w-4 mr-1" />
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="FR">FR</SelectItem>
                      <SelectItem value="EN">EN</SelectItem>
                      <SelectItem value="AR">AR</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button size="sm" onClick={handlePrint}>
                    <Printer className="h-4 w-4 mr-1" />
                    Print
                  </Button>
                </div>
              </div>

              {/* Preview Content */}
              <div className="flex-1 overflow-auto p-4 bg-gray-100" style={{ flex: '1 1 auto' }}>
                <div
                  className="mx-auto bg-white shadow-lg"
                  style={{
                    width: `${previewWidth}mm`,
                    transform: `scale(${previewZoom / 100})`,
                    transformOrigin: 'top center',
                  }}
                >
                  <iframe
                    ref={previewRef}
                    title="Technical File Preview"
                    className="w-full border-0"
                    style={{
                      height: `${(297 * previewWidth) / 210}mm`,
                      minHeight: '800px',
                    }}
                    srcDoc={getPreviewHTML()}
                    onLoad={() => setIsIframeLoaded(true)}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
