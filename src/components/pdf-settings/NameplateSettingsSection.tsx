"use client";

import { useState, useEffect } from "react";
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
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings, Eye, Save, Loader2, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import NameplatePreviewDialog from "@/components/nameplate/NameplatePreviewDialog";

export default function NameplateSettingsSection() {
  const { toast } = useToast();
  
  const [config, setConfig] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [selectedModelId, setSelectedModelId] = useState<string>("");
  const [models, setModels] = useState<any[]>([]);

  // Fetch initial data
  useEffect(() => {
    fetchConfig();
    fetchModels();
  }, []);

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/pdf-configuration");
      if (response.ok) {
        const data = await response.json();
        setConfig(data);
      } else {
        throw new Error("Failed to fetch PDF configuration");
      }
    } catch (error: any) {
      console.error("Error fetching config:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to load configuration",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchModels = async () => {
    try {
      const response = await fetch("/api/machines/models");
      if (response.ok) {
        const data = await response.json();
        // Filter only manufactured models
        const manufacturedModels = data.filter((m: any) => m.isManufactured);
        setModels(manufacturedModels);
        
        // Auto-select first model if available
        if (manufacturedModels.length > 0 && !selectedModelId) {
          setSelectedModelId(manufacturedModels[0].id);
        }
      }
    } catch (error) {
      console.error("Error fetching models:", error);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await fetch("/api/pdf-configuration", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: "Nameplate settings saved successfully",
        });
      } else {
        const error = await response.json();
        throw new Error(error.error || "Failed to save settings");
      }
    } catch (error: any) {
      console.error("Error saving config:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to save settings",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const updateConfig = (key: string, value: any) => {
    setConfig((prev: any) => ({
      ...prev,
      [key]: value,
    }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground mr-2" />
        <span className="text-muted-foreground">Loading settings...</span>
      </div>
    );
  }

  if (!config) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        Failed to load configuration
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Preview Button */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Settings className="h-5 w-5" />
          <h3 className="text-lg font-semibold">Nameplate Settings</h3>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setPreviewOpen(true)}
            disabled={!selectedModelId}
          >
            <Eye className="h-4 w-4 mr-2" />
            Preview Nameplate
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            <Save className="h-4 w-4 mr-2" />
            {saving ? "Saving..." : "Save Settings"}
          </Button>
        </div>
      </div>

      <Separator />

      {/* Settings Tabs */}
      <Tabs defaultValue="layout" className="w-full">
        <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4">
          <TabsTrigger value="layout">Layout</TabsTrigger>
          <TabsTrigger value="fonts">Fonts</TabsTrigger>
          <TabsTrigger value="header">Header</TabsTrigger>
          <TabsTrigger value="specs">Specs</TabsTrigger>
          <TabsTrigger value="manufacturing">Manufacturing</TabsTrigger>
          <TabsTrigger value="company">Company Info</TabsTrigger>
          <TabsTrigger value="made-in">Made In Algeria</TabsTrigger>
        </TabsList>

        <ScrollArea className="h-[600px] w-full mt-4">
          {/* Layout Tab */}
          <TabsContent value="layout" className="space-y-6 mt-4">
            <div className="space-y-4">
              <div>
                <Label htmlFor="direction">Direction</Label>
                <Select
                  value={config.nameplateDirection}
                  onValueChange={(value) => updateConfig("nameplateDirection", value)}
                >
                  <SelectTrigger id="direction">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LTR">Left to Right (LTR)</SelectItem>
                    <SelectItem value="RTL">Right to Left (RTL)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="language">Language</Label>
                <Select
                  value={config.nameplateLanguage}
                  onValueChange={(value) => updateConfig("nameplateLanguage", value)}
                >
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

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="padding">Padding (px)</Label>
                  <Input
                    id="padding"
                    type="number"
                    value={config.nameplatePadding}
                    onChange={(e) => updateConfig("nameplatePadding", parseInt(e.target.value))}
                  />
                </div>
                <div>
                  <Label htmlFor="borderWidth">Border Width (px)</Label>
                  <Input
                    id="borderWidth"
                    type="number"
                    value={config.nameplateBorderWidth}
                    onChange={(e) => updateConfig("nameplateBorderWidth", parseInt(e.target.value))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="borderColor">Border Color</Label>
                  <div className="flex gap-2">
                    <Input
                      id="borderColor"
                      type="color"
                      value={config.nameplateBorderColor}
                      onChange={(e) => updateConfig("nameplateBorderColor", e.target.value)}
                      className="flex-1"
                    />
                    <Input
                      type="text"
                      value={config.nameplateBorderColor}
                      onChange={(e) => updateConfig("nameplateBorderColor", e.target.value)}
                      className="flex-1"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="backgroundColor">Background Color</Label>
                  <div className="flex gap-2">
                    <Input
                      id="backgroundColor"
                      type="color"
                      value={config.nameplateBackgroundColor}
                      onChange={(e) => updateConfig("nameplateBackgroundColor", e.target.value)}
                      className="flex-1"
                    />
                    <Input
                      type="text"
                      value={config.nameplateBackgroundColor}
                      onChange={(e) => updateConfig("nameplateBackgroundColor", e.target.value)}
                      className="flex-1"
                    />
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Fonts Tab */}
          <TabsContent value="fonts" className="space-y-6 mt-4">
            <div className="space-y-6">
              {/* Company Name Fonts */}
              <div className="space-y-4 p-4 border rounded-lg">
                <h4 className="font-semibold mb-4">Company Name</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="companyNameFontFamily">Font Family</Label>
                    <Select
                      value={config.nameplateCompanyNameFontFamily}
                      onValueChange={(value) => updateConfig("nameplateCompanyNameFontFamily", value)}
                    >
                      <SelectTrigger id="companyNameFontFamily">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="HELVETICA">Helvetica</SelectItem>
                        <SelectItem value="TIMES_ROMAN">Times Roman</SelectItem>
                        <SelectItem value="COURIER">Courier</SelectItem>
                        <SelectItem value="ARIAL">Arial</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="companyNameFontSize">Font Size (px)</Label>
                    <Input
                      id="companyNameFontSize"
                      type="number"
                      value={config.nameplateCompanyNameFontSize}
                      onChange={(e) => updateConfig("nameplateCompanyNameFontSize", parseInt(e.target.value))}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="companyNameColor">Text Color</Label>
                    <div className="flex gap-2">
                      <Input
                        id="companyNameColor"
                        type="color"
                        value={config.nameplateCompanyNameTextColor}
                        onChange={(e) => updateConfig("nameplateCompanyNameTextColor", e.target.value)}
                        className="flex-1"
                      />
                      <Input
                        type="text"
                        value={config.nameplateCompanyNameTextColor}
                        onChange={(e) => updateConfig("nameplateCompanyNameTextColor", e.target.value)}
                        className="flex-1"
                      />
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 pt-4">
                    <Checkbox
                      id="companyNameBold"
                      checked={config.nameplateCompanyNameBold}
                      onCheckedChange={(checked) => updateConfig("nameplateCompanyNameBold", checked)}
                    />
                    <Label htmlFor="companyNameBold" className="cursor-pointer">Bold</Label>
                  </div>
                </div>
              </div>

              {/* Machine Name Fonts */}
              <div className="space-y-4 p-4 border rounded-lg">
                <h4 className="font-semibold mb-4">Machine Name</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="machineNameFontFamily">Font Family</Label>
                    <Select
                      value={config.nameplateMachineNameFontFamily}
                      onValueChange={(value) => updateConfig("nameplateMachineNameFontFamily", value)}
                    >
                      <SelectTrigger id="machineNameFontFamily">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="HELVETICA">Helvetica</SelectItem>
                        <SelectItem value="TIMES_ROMAN">Times Roman</SelectItem>
                        <SelectItem value="COURIER">Courier</SelectItem>
                        <SelectItem value="ARIAL">Arial</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="machineNameFontSize">Font Size (px)</Label>
                    <Input
                      id="machineNameFontSize"
                      type="number"
                      value={config.nameplateMachineNameFontSize}
                      onChange={(e) => updateConfig("nameplateMachineNameFontSize", parseInt(e.target.value))}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="machineNameColor">Text Color</Label>
                    <div className="flex gap-2">
                      <Input
                        id="machineNameColor"
                        type="color"
                        value={config.nameplateMachineNameTextColor}
                        onChange={(e) => updateConfig("nameplateMachineNameTextColor", e.target.value)}
                        className="flex-1"
                      />
                      <Input
                        type="text"
                        value={config.nameplateMachineNameTextColor}
                        onChange={(e) => updateConfig("nameplateMachineNameTextColor", e.target.value)}
                        className="flex-1"
                      />
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 pt-4">
                    <Checkbox
                      id="machineNameBold"
                      checked={config.nameplateMachineNameBold}
                      onCheckedChange={(checked) => updateConfig("nameplateMachineNameBold", checked)}
                    />
                    <Label htmlFor="machineNameBold" className="cursor-pointer">Bold</Label>
                  </div>
                </div>
              </div>

              {/* Spec Label Fonts */}
              <div className="space-y-4 p-4 border rounded-lg">
                <h4 className="font-semibold mb-4">Specification Labels</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="specLabelFontFamily">Font Family</Label>
                    <Select
                      value={config.nameplateSpecLabelFontFamily}
                      onValueChange={(value) => updateConfig("nameplateSpecLabelFontFamily", value)}
                    >
                      <SelectTrigger id="specLabelFontFamily">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="HELVETICA">Helvetica</SelectItem>
                        <SelectItem value="TIMES_ROMAN">Times Roman</SelectItem>
                        <SelectItem value="COURIER">Courier</SelectItem>
                        <SelectItem value="ARIAL">Arial</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="specLabelFontSize">Font Size (px)</Label>
                    <Input
                      id="specLabelFontSize"
                      type="number"
                      value={config.nameplateSpecLabelFontSize}
                      onChange={(e) => updateConfig("nameplateSpecLabelFontSize", parseInt(e.target.value))}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="specLabelColor">Text Color</Label>
                    <div className="flex gap-2">
                      <Input
                        id="specLabelColor"
                        type="color"
                        value={config.nameplateSpecLabelTextColor}
                        onChange={(e) => updateConfig("nameplateSpecLabelTextColor", e.target.value)}
                        className="flex-1"
                      />
                      <Input
                        type="text"
                        value={config.nameplateSpecLabelTextColor}
                        onChange={(e) => updateConfig("nameplateSpecLabelTextColor", e.target.value)}
                        className="flex-1"
                      />
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 pt-4">
                    <Checkbox
                      id="specLabelBold"
                      checked={config.nameplateSpecLabelBold}
                      onCheckedChange={(checked) => updateConfig("nameplateSpecLabelBold", checked)}
                    />
                    <Label htmlFor="specLabelBold" className="cursor-pointer">Bold</Label>
                  </div>
                </div>
              </div>

              {/* Spec Value Fonts */}
              <div className="space-y-4 p-4 border rounded-lg">
                <h4 className="font-semibold mb-4">Specification Values</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="specValueFontFamily">Font Family</Label>
                    <Select
                      value={config.nameplateSpecValueFontFamily}
                      onValueChange={(value) => updateConfig("nameplateSpecValueFontFamily", value)}
                    >
                      <SelectTrigger id="specValueFontFamily">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="HELVETICA">Helvetica</SelectItem>
                        <SelectItem value="TIMES_ROMAN">Times Roman</SelectItem>
                        <SelectItem value="COURIER">Courier</SelectItem>
                        <SelectItem value="ARIAL">Arial</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="specValueFontSize">Font Size (px)</Label>
                    <Input
                      id="specValueFontSize"
                      type="number"
                      value={config.nameplateSpecValueFontSize}
                      onChange={(e) => updateConfig("nameplateSpecValueFontSize", parseInt(e.target.value))}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="specValueColor">Text Color</Label>
                    <div className="flex gap-2">
                      <Input
                        id="specValueColor"
                        type="color"
                        value={config.nameplateSpecValueTextColor}
                        onChange={(e) => updateConfig("nameplateSpecValueTextColor", e.target.value)}
                        className="flex-1"
                      />
                      <Input
                        type="text"
                        value={config.nameplateSpecValueTextColor}
                        onChange={(e) => updateConfig("nameplateSpecValueTextColor", e.target.value)}
                        className="flex-1"
                      />
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 pt-4">
                    <Checkbox
                      id="specValueBold"
                      checked={config.nameplateSpecValueBold}
                      onCheckedChange={(checked) => updateConfig("nameplateSpecValueBold", checked)}
                    />
                    <Label htmlFor="specValueBold" className="cursor-pointer">Bold</Label>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Header Tab */}
          <TabsContent value="header" className="space-y-6 mt-4">
            <div className="space-y-4">
              <div className="space-y-4 p-4 border rounded-lg">
                <h4 className="font-semibold mb-4">Logo Settings</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="logoScaling">Logo Scaling</Label>
                    <Input
                      id="logoScaling"
                      type="number"
                      step="0.1"
                      value={config.nameplateLogoScaling}
                      onChange={(e) => updateConfig("nameplateLogoScaling", parseFloat(e.target.value))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="logoOffsetX">Horizontal Offset (px)</Label>
                    <Input
                      id="logoOffsetX"
                      type="number"
                      value={config.nameplateLogoOffsetX}
                      onChange={(e) => updateConfig("nameplateLogoOffsetX", parseInt(e.target.value))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="logoOffsetY">Vertical Offset (px)</Label>
                    <Input
                      id="logoOffsetY"
                      type="number"
                      value={config.nameplateLogoOffsetY}
                      onChange={(e) => updateConfig("nameplateLogoOffsetY", parseInt(e.target.value))}
                    />
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Specs Tab */}
          <TabsContent value="specs" className="space-y-6 mt-4">
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Selected specs will be displayed on the nameplate (maximum 4 specs)
              </p>
              <div className="p-4 border rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground">
                  Spec selection is done in the preview dialog. Click "Preview Nameplate" to select which specs to display.
                </p>
              </div>
            </div>
          </TabsContent>

          {/* Manufacturing Tab */}
          <TabsContent value="manufacturing" className="space-y-6 mt-4">
            <div className="space-y-4">
              <div className="space-y-4 p-4 border rounded-lg">
                <h4 className="font-semibold mb-4">Manufacturing Info</h4>
                <div>
                  <Label htmlFor="manufacturingPlace">Manufacturing Place</Label>
                  <Input
                    id="manufacturingPlace"
                    value={config.nameplateManufacturingPlace}
                    onChange={(e) => updateConfig("nameplateManufacturingPlace", e.target.value)}
                    placeholder="e.g., M'Sila, Algeria"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div>
                    <Label htmlFor="manufacturingInfoFontFamily">Font Family</Label>
                    <Select
                      value={config.nameplateManufacturingInfoFontFamily}
                      onValueChange={(value) => updateConfig("nameplateManufacturingInfoFontFamily", value)}
                    >
                      <SelectTrigger id="manufacturingInfoFontFamily">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="HELVETICA">Helvetica</SelectItem>
                        <SelectItem value="TIMES_ROMAN">Times Roman</SelectItem>
                        <SelectItem value="COURIER">Courier</SelectItem>
                        <SelectItem value="ARIAL">Arial</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="manufacturingInfoFontSize">Font Size (px)</Label>
                    <Input
                      id="manufacturingInfoFontSize"
                      type="number"
                      value={config.nameplateManufacturingInfoFontSize}
                      onChange={(e) => updateConfig("nameplateManufacturingInfoFontSize", parseInt(e.target.value))}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="manufacturingInfoColor">Text Color</Label>
                  <div className="flex gap-2">
                    <Input
                      id="manufacturingInfoColor"
                      type="color"
                      value={config.nameplateManufacturingInfoTextColor}
                      onChange={(e) => updateConfig("nameplateManufacturingInfoTextColor", e.target.value)}
                      className="flex-1"
                    />
                    <Input
                      type="text"
                      value={config.nameplateManufacturingInfoTextColor}
                      onChange={(e) => updateConfig("nameplateManufacturingInfoTextColor", e.target.value)}
                      className="flex-1"
                    />
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Company Info Tab */}
          <TabsContent value="company" className="space-y-6 mt-4">
            <div className="space-y-4">
              <div className="space-y-4 p-4 border rounded-lg">
                <h4 className="font-semibold mb-4">Company Info Font</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="companyInfoFontFamily">Font Family</Label>
                    <Select
                      value={config.nameplateCompanyInfoFontFamily}
                      onValueChange={(value) => updateConfig("nameplateCompanyInfoFontFamily", value)}
                    >
                      <SelectTrigger id="companyInfoFontFamily">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="HELVETICA">Helvetica</SelectItem>
                        <SelectItem value="TIMES_ROMAN">Times Roman</SelectItem>
                        <SelectItem value="COURIER">Courier</SelectItem>
                        <SelectItem value="ARIAL">Arial</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="companyInfoFontSize">Font Size (px)</Label>
                    <Input
                      id="companyInfoFontSize"
                      type="number"
                      value={config.nameplateCompanyInfoFontSize}
                      onChange={(e) => updateConfig("nameplateCompanyInfoFontSize", parseInt(e.target.value))}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="companyInfoColor">Text Color</Label>
                  <div className="flex gap-2">
                    <Input
                      id="companyInfoColor"
                      type="color"
                      value={config.nameplateCompanyInfoTextColor}
                      onChange={(e) => updateConfig("nameplateCompanyInfoTextColor", e.target.value)}
                      className="flex-1"
                    />
                    <Input
                      type="text"
                      value={config.nameplateCompanyInfoTextColor}
                      onChange={(e) => updateConfig("nameplateCompanyInfoTextColor", e.target.value)}
                      className="flex-1"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4 p-4 border rounded-lg">
                <h4 className="font-semibold mb-4">Include Fields</h4>
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="includeAddress"
                      checked={config.nameplateIncludeAddress}
                      onCheckedChange={(checked) => updateConfig("nameplateIncludeAddress", checked)}
                    />
                    <Label htmlFor="includeAddress" className="cursor-pointer">Address</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="includePhone"
                      checked={config.nameplateIncludePhone}
                      onCheckedChange={(checked) => updateConfig("nameplateIncludePhone", checked)}
                    />
                    <Label htmlFor="includePhone" className="cursor-pointer">Phone</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="includeEmail"
                      checked={config.nameplateIncludeEmail}
                      onCheckedChange={(checked) => updateConfig("nameplateIncludeEmail", checked)}
                    />
                    <Label htmlFor="includeEmail" className="cursor-pointer">Email</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="includeNif"
                      checked={config.nameplateIncludeNif}
                      onCheckedChange={(checked) => updateConfig("nameplateIncludeNif", checked)}
                    />
                    <Label htmlFor="includeNif" className="cursor-pointer">NIF</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="includeNis"
                      checked={config.nameplateIncludeNis}
                      onCheckedChange={(checked) => updateConfig("nameplateIncludeNis", checked)}
                    />
                    <Label htmlFor="includeNis" className="cursor-pointer">NIS</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="includeRcn"
                      checked={config.nameplateIncludeRcn}
                      onCheckedChange={(checked) => updateConfig("nameplateIncludeRcn", checked)}
                    />
                    <Label htmlFor="includeRcn" className="cursor-pointer">RCN</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="includeRib"
                      checked={config.nameplateIncludeRib}
                      onCheckedChange={(checked) => updateConfig("nameplateIncludeRib", checked)}
                    />
                    <Label htmlFor="includeRib" className="cursor-pointer">RIB</Label>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Made In Algeria Tab */}
          <TabsContent value="made-in" className="space-y-6 mt-4">
            <div className="space-y-4">
              <div className="flex items-center space-x-2 mb-4">
                <Checkbox
                  id="includeMadeInAlgeria"
                  checked={config.nameplateIncludeMadeInAlgeria}
                  onCheckedChange={(checked) => updateConfig("nameplateIncludeMadeInAlgeria", checked)}
                />
                <Label htmlFor="includeMadeInAlgeria" className="cursor-pointer">
                  Include "Made in Algeria" Text
                </Label>
              </div>

              <div className="space-y-4 p-4 border rounded-lg">
                <h4 className="font-semibold mb-4">Text Settings</h4>
                <div>
                  <Label htmlFor="madeInAlgeriaText">Text</Label>
                  <Input
                    id="madeInAlgeriaText"
                    value={config.nameplateMadeInAlgeriaText}
                    onChange={(e) => updateConfig("nameplateMadeInAlgeriaText", e.target.value)}
                    placeholder="e.g., Made in Algeria"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div>
                    <Label htmlFor="madeInAlgeriaFontFamily">Font Family</Label>
                    <Select
                      value={config.nameplateMadeInAlgeriaFontFamily}
                      onValueChange={(value) => updateConfig("nameplateMadeInAlgeriaFontFamily", value)}
                    >
                      <SelectTrigger id="madeInAlgeriaFontFamily">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="HELVETICA">Helvetica</SelectItem>
                        <SelectItem value="TIMES_ROMAN">Times Roman</SelectItem>
                        <SelectItem value="COURIER">Courier</SelectItem>
                        <SelectItem value="ARIAL">Arial</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="madeInAlgeriaFontSize">Font Size (px)</Label>
                    <Input
                      id="madeInAlgeriaFontSize"
                      type="number"
                      value={config.nameplateMadeInAlgeriaFontSize}
                      onChange={(e) => updateConfig("nameplateMadeInAlgeriaFontSize", parseInt(e.target.value))}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="madeInAlgeriaColor">Text Color</Label>
                    <div className="flex gap-2">
                      <Input
                        id="madeInAlgeriaColor"
                        type="color"
                        value={config.nameplateMadeInAlgeriaTextColor}
                        onChange={(e) => updateConfig("nameplateMadeInAlgeriaTextColor", e.target.value)}
                        className="flex-1"
                      />
                      <Input
                        type="text"
                        value={config.nameplateMadeInAlgeriaTextColor}
                        onChange={(e) => updateConfig("nameplateMadeInAlgeriaTextColor", e.target.value)}
                        className="flex-1"
                      />
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 pt-4">
                    <Checkbox
                      id="madeInAlgeriaBold"
                      checked={config.nameplateMadeInAlgeriaBold}
                      onCheckedChange={(checked) => updateConfig("nameplateMadeInAlgeriaBold", checked)}
                    />
                    <Label htmlFor="madeInAlgeriaBold" className="cursor-pointer">Bold</Label>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>
        </ScrollArea>
      </Tabs>

      {/* Model Selection for Preview */}
      <Separator />
      <div className="space-y-4">
        <Label>Preview Model</Label>
        <Select
          value={selectedModelId}
          onValueChange={setSelectedModelId}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select a manufactured model to preview" />
          </SelectTrigger>
          <SelectContent>
            {models.map((model) => (
              <SelectItem key={model.id} value={model.id}>
                {model.family?.name} {model.name} ({model.code})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {models.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No manufactured models available. Create a manufactured model in the Machines page first.
          </p>
        )}
      </div>

      {/* Preview Dialog */}
      <NameplatePreviewDialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        modelId={selectedModelId}
      />
    </div>
  );
}
