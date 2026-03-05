/**
 * GET /api/models/[id]/nameplate-info
 * Fetch all data needed to generate a nameplate for a machine model
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentYear } from '@/lib/nameplatePreviewUtils';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const modelId = params.id;

    // Fetch machine model with family and specs
    const model = await db.machineModel.findUnique({
      where: { id: modelId },
      include: {
        family: true,
        modelSpecs: {
          include: {
            specDefinition: true,
          },
          orderBy: {
            sortOrder: 'asc',
          },
        },
      },
    });

    if (!model) {
      return NextResponse.json(
        { error: 'Machine model not found' },
        { status: 404 }
      );
    }

    // Check if model is manufactured
    if (!model.isManufactured) {
      return NextResponse.json(
        { error: 'Nameplates are only available for manufactured models' },
        { status: 400 }
      );
    }

    // Fetch company with logos
    const company = await db.company.findFirst({
      include: {
        logos: {
          where: { isActive: true },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!company) {
      return NextResponse.json(
        { error: 'Company not found' },
        { status: 404 }
      );
    }

    // Get PDF configuration
    let pdfConfig = await db.pDFConfiguration.findFirst();

    if (!pdfConfig) {
      // Create default config if not exists
      pdfConfig = await db.pDFConfiguration.create({
        data: {},
      });
    }

    // Generate serial number (SN-YYYY-XXXX)
    const year = getCurrentYear();
    const serialNumber = `SN-${year}-0001`;

    // Get manufacturing date (today)
    const today = new Date();
    const manufacturingDate = `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(2, '0')}/${year}`;

    return NextResponse.json({
      success: true,
      model: {
        id: model.id,
        name: model.name,
        code: model.code,
        isManufactured: model.isManufactured,
        family: model.family,
        modelSpecs: model.modelSpecs,
      },
      company: {
        id: company.id,
        name: company.name,
        address: company.address,
        phoneNumbers: company.phoneNumbers ? JSON.parse(company.phoneNumbers) : [],
        emails: company.emails ? JSON.parse(company.emails) : [],
        nif: company.nif,
        nis: company.nis,
        rcn: company.rcn,
        rib: company.rib,
        logos: company.logos,
        activeLogoId: company.activeLogoId,
      },
      config: {
        useInNameplate: pdfConfig.useInNameplate ?? true,
        nameplateLogoScaling: pdfConfig.nameplateLogoScaling ?? 1.5,
        nameplateLogoOffsetX: pdfConfig.nameplateLogoOffsetX ?? 0,
        nameplateLogoOffsetY: pdfConfig.nameplateLogoOffsetY ?? 25,
        nameplateCompanyNameFontFamily: pdfConfig.nameplateCompanyNameFontFamily ?? 'HELVETICA',
        nameplateCompanyNameFontSize: pdfConfig.nameplateCompanyNameFontSize ?? 18,
        nameplateCompanyNameTextColor: pdfConfig.nameplateCompanyNameTextColor ?? '#000000',
        nameplateCompanyNameBold: pdfConfig.nameplateCompanyNameBold ?? true,
        nameplateMachineNameFontFamily: pdfConfig.nameplateMachineNameFontFamily ?? 'HELVETICA',
        nameplateMachineNameFontSize: pdfConfig.nameplateMachineNameFontSize ?? 16,
        nameplateMachineNameTextColor: pdfConfig.nameplateMachineNameTextColor ?? '#000000',
        nameplateMachineNameBold: pdfConfig.nameplateMachineNameBold ?? true,
        nameplateSpecLabelFontFamily: pdfConfig.nameplateSpecLabelFontFamily ?? 'HELVETICA',
        nameplateSpecLabelFontSize: pdfConfig.nameplateSpecLabelFontSize ?? 10,
        nameplateSpecLabelTextColor: pdfConfig.nameplateSpecLabelTextColor ?? '#666666',
        nameplateSpecLabelBold: pdfConfig.nameplateSpecLabelBold ?? true,
        nameplateSpecValueFontFamily: pdfConfig.nameplateSpecValueFontFamily ?? 'HELVETICA',
        nameplateSpecValueFontSize: pdfConfig.nameplateSpecValueFontSize ?? 10,
        nameplateSpecValueTextColor: pdfConfig.nameplateSpecValueTextColor ?? '#000000',
        nameplateSpecValueBold: pdfConfig.nameplateSpecValueBold ?? false,
        nameplateManufacturingInfoFontFamily: pdfConfig.nameplateManufacturingInfoFontFamily ?? 'HELVETICA',
        nameplateManufacturingInfoFontSize: pdfConfig.nameplateManufacturingInfoFontSize ?? 10,
        nameplateManufacturingInfoTextColor: pdfConfig.nameplateManufacturingInfoTextColor ?? '#000000',
        nameplateCompanyInfoFontFamily: pdfConfig.nameplateCompanyInfoFontFamily ?? 'HELVETICA',
        nameplateCompanyInfoFontSize: pdfConfig.nameplateCompanyInfoFontSize ?? 9,
        nameplateCompanyInfoTextColor: pdfConfig.nameplateCompanyInfoTextColor ?? '#666666',
        nameplateDirection: pdfConfig.nameplateDirection ?? 'LTR',
        nameplateLanguage: pdfConfig.nameplateLanguage ?? 'FR',
        nameplatePadding: pdfConfig.nameplatePadding ?? 20,
        nameplateBorderWidth: pdfConfig.nameplateBorderWidth ?? 2,
        nameplateBorderColor: pdfConfig.nameplateBorderColor ?? '#000000',
        nameplateBackgroundColor: pdfConfig.nameplateBackgroundColor ?? '#FFFFFF',
        nameplateSelectedSpecIds: pdfConfig.nameplateSelectedSpecIds ?? '[]',
        nameplateManufacturingPlace: pdfConfig.nameplateManufacturingPlace ?? "M'Sila, Algeria",
        nameplateIncludeAddress: pdfConfig.nameplateIncludeAddress ?? true,
        nameplateIncludePhone: pdfConfig.nameplateIncludePhone ?? true,
        nameplateIncludeEmail: pdfConfig.nameplateIncludeEmail ?? true,
        nameplateIncludeNif: pdfConfig.nameplateIncludeNif ?? false,
        nameplateIncludeNis: pdfConfig.nameplateIncludeNis ?? false,
        nameplateIncludeRcn: pdfConfig.nameplateIncludeRcn ?? false,
        nameplateIncludeRib: pdfConfig.nameplateIncludeRib ?? false,
        nameplateIncludeMadeInAlgeria: pdfConfig.nameplateIncludeMadeInAlgeria ?? true,
        nameplateMadeInAlgeriaText: pdfConfig.nameplateMadeInAlgeriaText ?? 'Made in Algeria',
        nameplateMadeInAlgeriaFontFamily: pdfConfig.nameplateMadeInAlgeriaFontFamily ?? 'HELVETICA',
        nameplateMadeInAlgeriaFontSize: pdfConfig.nameplateMadeInAlgeriaFontSize ?? 10,
        nameplateMadeInAlgeriaTextColor: pdfConfig.nameplateMadeInAlgeriaTextColor ?? '#000000',
        nameplateMadeInAlgeriaBold: pdfConfig.nameplateMadeInAlgeriaBold ?? true,
      },
      serialNumber,
      manufacturingDate,
    });
  } catch (error: any) {
    console.error('Error fetching nameplate info:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch nameplate info' },
      { status: 500 }
    );
  }
}
