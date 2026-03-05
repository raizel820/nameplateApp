"use client";

import { useState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Printer,
  Download,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Settings,
  FileText,
  X,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type {
  MachineModel,
  NameplatePreviewData,
  NameplateConfig,
  Company,
} from "@/lib/nameplatePreviewUtils";
import {
  prepareNameplateData,
  generatePreviewHTML,
  generatePDFFromHTML,
  printHTMLWithIframe,
} from "@/lib/nameplatePreviewUtils";

interface NameplatePreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  model?: MachineModel;
  modelId?: string;
  orderItemId?: string;
  serialNumber?: string;
  manufacturingDate?: string;
}

export default function NameplatePreviewDialog({
  open,
  onOpenChange,
  model,
  modelId,
  orderItemId,
  serialNumber: initialSerialNumber,
  manufacturingDate: initialManufacturingDate,
}: NameplatePreviewDialogProps) {
  const { toast } = useToast();

  // State
  const [previewData, setPreviewData] = useState<NameplatePreviewData | null>(null);
  const [loading, setLoading] = useState(false);
  const [generatingPDF, setGeneratingPDF] = useState(false);
  const [showSettings, setShowSettings] = useState(true);

  // Settings state
  const [selectedSpecIds, setSelectedSpecIds] = useState<string[]>([]);
  const [serialNumber, setSerialNumber] = useState(initialSerialNumber || "");
  const [manufacturingDate, setManufacturingDate] = useState(
    initialManufacturingDate || ""
  );
  const [language, setLanguage] = useState<"FR" | "EN" | "AR">("FR");

  // Zoom state
  const [zoom, setZoom] = useState(100);

  // Preview ref
  const previewRef = useRef<HTMLIFrameElement>(null);

  // Fetch data when dialog opens
  useEffect(() => {
    if (open) {
      fetchData();
    }
  }, [open, model, modelId, orderItemId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Determine which endpoint to use
      const endpoint = orderItemId
        ? `/api/order-items/${orderItemId}/nameplate-info`
        : modelId
        ? `/api/models/${modelId}/nameplate-info`
        : `/api/models/${model?.id}/nameplate-info`;

      const response = await fetch(endpoint);

      if (!response.ok) {
        throw new Error("Failed to fetch nameplate data");
      }

      const data = await response.json();

      // Set initial values
      setSelectedSpecIds(data.config.nameplateSelectedSpecIds ? JSON.parse(data.config.nameplateSelectedSpecIds) : []);
      setSerialNumber(data.serialNumber || "");
      setManufacturingDate(data.manufacturingDate || "");
      setLanguage(data.config.nameplateLanguage || "FR");

      setPreviewData(data);
    } catch (error: any) {
      console.error("Error fetching nameplate data:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to load nameplate data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePreview = async () => {
    if (!previewData || !previewData.model) return;

    setLoading(true);
    try {
      // Prepare nameplate data with current settings
      const data = await prepareNameplateData(
        {
          ...previewData.model,
          modelSpecs: previewData.company.modelSpecs, // This needs to be updated
        },
        previewData.company,
        {
          ...previewData.config,
          nameplateSelectedSpecIds: JSON.stringify(selectedSpecIds),
          nameplateLanguage: language,
        },
        {
          selectedSpecIds: JSON.stringify(selectedSpecIds),
          serialNumber: serialNumber || undefined,
          manufacturingDate: manufacturingDate || undefined,
        }
      );

      if (data) {
        setPreviewData(data);

        // Update preview iframe
        if (previewRef.current) {
          const html = generatePreviewHTML(data);
          const doc = previewRef.current.contentDocument || previewRef.current.contentWindow?.document;
          if (doc) {
            doc.open();
            doc.write(html);
            doc.close();
          }
        }
      }
    } catch (error: any) {
      console.error("Error generating preview:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to generate preview",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = async () => {
    if (!previewData) return;

    try {
      const html = generatePreviewHTML(previewData);
      await printHTMLWithIframe(html);
    } catch (error: any) {
      console.error("Error printing nameplate:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to print nameplate",
        variant: "destructive",
      });
    }
  };

  const handleDownloadPDF = async () => {
    if (!previewData) return;

    setGeneratingPDF(true);
    try {
      const html = generatePreviewHTML(previewData);
      const fileName = `nameplate-${previewData.model.code}.pdf`;
      await generatePDFFromHTML(html, fileName);
      toast({
        title: "Success",
        description: "Nameplate PDF downloaded successfully",
      });
    } catch (error: any) {
      console.error("Error downloading PDF:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to download PDF",
        variant: "destructive",
      });
    } finally {
      setGeneratingPDF(false);
    }
  };

  const handleSpecToggle = (specId: string) => {
    if (selectedSpecIds.includes(specId)) {
      setSelectedSpecIds(selectedSpecIds.filter((id) => id !== specId));
    } else if (selectedSpecIds.length < 4) {
      setSelectedSpecIds([...selectedSpecIds, specId]);
    } else {
      toast({
        title: "Maximum Specs Reached",
        description: "You can only select up to 4 specifications",
        variant: "destructive",
      });
    }
  };

  const handleZoomChange = (newZoom: number) => {
    setZoom(Math.max(50, Math.min(200, newZoom)));
  };

  // Update preview when settings change
  useEffect(() => {
    if (previewData && !loading) {
      handleGeneratePreview();
    }
  }, [selectedSpecIds, serialNumber, manufacturingDate, language]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="!max-w-[95vw] !sm:max-w-[95vw] !w-[95vw] max-h-[90vh] overflow-hidden p-0">
        <DialogHeader className="px-6 py-4 border-b">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              <DialogTitle>Machine Nameplate Preview</DialogTitle>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setShowSettings(!showSettings)}
              >
                <Settings className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <DialogDescription>
            Preview and customize the machine nameplate before printing or downloading as PDF
          </DialogDescription>
        </DialogHeader>

        <div className="flex h-[calc(90vh-80px)]">
          {/* Preview Area */}
          <div className="flex-1 flex flex-col p-6 overflow-auto bg-gray-50">
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                <span className="ml-2 text-muted-foreground">Loading...</span>
              </div>
            ) : !previewData || !previewData.model.isManufactured ? (
              <div className="flex flex-col items-center justify-center h-full gap-4">
                <AlertTriangle className="h-12 w-12 text-yellow-500" />
                <p className="text-muted-foreground">
                  {!previewData
                    ? "Failed to load nameplate data"
                    : "Nameplates are only available for manufactured models"}
                </p>
              </div>
            ) : (
              <>
                {/* Zoom Controls */}
                <div className="flex items-center justify-center gap-2 mb-4">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => handleZoomChange(zoom - 25)}
                    disabled={zoom <= 50}
                  >
                    <ZoomOut className="h-4 w-4" />
                  </Button>
                  <span className="text-sm font-medium min-w-[60px] text-center">
                    {zoom}%
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => handleZoomChange(zoom + 25)}
                    disabled={zoom >= 200}
                  >
                    <ZoomIn className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setZoom(100)}
                  >
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                </div>

                {/* Preview */}
                <div
                  className="flex-1 flex items-center justify-center bg-white border rounded-lg shadow-sm overflow-auto"
                  style={{ transform: `scale(${zoom / 100})` }}
                >
                  <iframe
                    ref={previewRef}
                    className="w-[150mm] h-[100mm] border-0"
                    title="Nameplate Preview"
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-center gap-4 mt-6">
                  <Button
                    variant="outline"
                    onClick={handlePrint}
                    disabled={!previewData}
                  >
                    <Printer className="h-4 w-4 mr-2" />
                    Print
                  </Button>
                  <Button
                    onClick={handleDownloadPDF}
                    disabled={!previewData || generatingPDF}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    {generatingPDF ? "Generating..." : "Download PDF"}
                  </Button>
                </div>
              </>
            )}
          </div>

          {/* Settings Sidebar */}
          {showSettings && (
            <div className="w-80 border-l bg-background flex flex-col">
              <div className="p-4 border-b">
                <h3 className="font-semibold flex items-center gap-2">
                  <Settings className="h-4 w-4" />
                  Nameplate Settings
                </h3>
              </div>

              <ScrollArea className="flex-1 p-4 space-y-6">
                {/* Serial Number */}
                <div className="space-y-2">
                  <Label htmlFor="serial-number">Serial Number</Label>
                  <Input
                    id="serial-number"
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    placeholder="SN-2026-0001"
                  />
                </div>

                {/* Manufacturing Date */}
                <div className="space-y-2">
                  <Label htmlFor="manufacturing-date">Manufacturing Date</Label>
                  <Input
                    id="manufacturing-date"
                    type="date"
                    value={manufacturingDate}
                    onChange={(e) => setManufacturingDate(e.target.value)}
                  />
                </div>

                {/* Language */}
                <div className="space-y-2">
                  <Label htmlFor="language">Language</Label>
                  <Select value={language} onValueChange={(v: any) => setLanguage(v)}>
                    <SelectTrigger id="language">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="FR">Français</SelectItem>
                      <SelectItem value="EN">English</SelectItem>
                      <SelectItem value="AR">العربية</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Spec Selection */}
                {previewData?.company?.modelSpecs && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label>Specifications</Label>
                      <span className="text-xs text-muted-foreground">
                        {selectedSpecIds.length}/4 selected
                      </span>
                    </div>
                    <ScrollArea className="h-48 border rounded-md p-2">
                      <div className="space-y-2">
                        {previewData.company.modelSpecs
                          .sort((a: any, b: any) => a.sortOrder - b.sortOrder)
                          .map((spec: any) => {
                            const isSelected = selectedSpecIds.includes(spec.specDefinitionId);
                            return (
                              <div
                                key={spec.specDefinitionId}
                                className="flex items-start gap-2 p-2 rounded hover:bg-muted"
                              >
                                <Checkbox
                                  id={`spec-${spec.specDefinitionId}`}
                                  checked={isSelected}
                                  onCheckedChange={() => handleSpecToggle(spec.specDefinitionId)}
                                  disabled={!isSelected && selectedSpecIds.length >= 4}
                                />
                                <div className="flex-1 min-w-0">
                                  <Label
                                    htmlFor={`spec-${spec.specDefinitionId}`}
                                    className="font-medium text-sm cursor-pointer truncate"
                                  >
                                    {spec.specDefinition.labelEn || spec.specDefinition.code}
                                  </Label>
                                  <p className="text-xs text-muted-foreground truncate">
                                    {spec.specDefinition.unit && `(${spec.specDefinition.unit})`}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        {previewData.company.modelSpecs.length === 0 && (
                          <p className="text-sm text-muted-foreground text-center py-4">
                            No specifications available
                          </p>
                        )}
                      </div>
                    </ScrollArea>
                    <p className="text-xs text-muted-foreground">
                      Select up to 4 specifications to display on the nameplate
                    </p>
                  </div>
                )}

                {/* Manufacturing Place (Read-only) */}
                <div className="space-y-2">
                  <Label>Manufacturing Place</Label>
                  <Input
                    value={previewData?.config.nameplateManufacturingPlace || ""}
                    disabled
                  />
                  <p className="text-xs text-muted-foreground">
                    Configure in PDF Settings
                  </p>
                </div>
              </ScrollArea>

              <div className="p-4 border-t">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setShowSettings(false)}
                >
                  <X className="h-4 w-4 mr-2" />
                  Close Settings
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
