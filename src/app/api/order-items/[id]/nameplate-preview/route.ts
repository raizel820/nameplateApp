/**
 * POST /api/order-items/[id]/nameplate-preview
 * Generate nameplate HTML for an order item
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { prepareNameplateData, generatePreviewHTML } from '@/lib/nameplatePreviewUtils';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const orderItemId = params.id;
    const body = await request.json();
    const {
      selectedSpecIds,
      serialNumber,
      manufacturingDate,
      manufacturingPlace,
    } = body;

    // Fetch order item with model and order
    const orderItem = await db.orderItem.findUnique({
      where: { id: orderItemId },
      include: {
        model: {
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
        },
        order: true,
      },
    });

    if (!orderItem) {
      return NextResponse.json(
        { error: 'Order item not found' },
        { status: 404 }
      );
    }

    const model = orderItem.model;
    if (!model || !model.isManufactured) {
      return NextResponse.json(
        { error: 'Order item does not have a manufactured model' },
        { status: 400 }
      );
    }

    // Try to use snapshot data first, fall back to live data
    let company;
    let pdfConfig;

    const order = orderItem.order;

    if (order.snapshotCompany && order.snapshotPdfConfig) {
      try {
        company = JSON.parse(order.snapshotCompany);
        pdfConfig = JSON.parse(order.snapshotPdfConfig);
      } catch (error) {
        console.error('Error parsing snapshots, falling back to live data:', error);
      }
    }

    if (!company) {
      company = await db.company.findFirst({
        include: {
          logos: {
            where: { isActive: true },
            orderBy: { createdAt: 'desc' },
          },
        },
      });
    }

    if (!pdfConfig) {
      pdfConfig = await db.pDFConfiguration.findFirst();
      if (!pdfConfig) {
        pdfConfig = await db.pDFConfiguration.create({ data: {} });
      }
    }

    // Build config object
    const config = {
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
      nameplateSelectedSpecIds: selectedSpecIds || pdfConfig.nameplateSelectedSpecIds || '[]',
      nameplateManufacturingPlace: manufacturingPlace || pdfConfig.nameplateManufacturingPlace || "M'Sila, Algeria",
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
    };

    // Prepare nameplate data
    const data = await prepareNameplateData(
      {
        id: model.id,
        name: model.name,
        code: model.code,
        isManufactured: model.isManufactured,
        family: model.family,
        modelSpecs: model.modelSpecs,
      },
      company,
      config,
      {
        selectedSpecIds,
        serialNumber,
        manufacturingDate,
        manufacturingPlace,
      }
    );

    if (!data) {
      return NextResponse.json(
        { error: 'Failed to prepare nameplate data' },
        { status: 500 }
      );
    }

    // Generate HTML
    const html = generatePreviewHTML(data);

    return NextResponse.json({
      success: true,
      html,
      data,
    });
  } catch (error: any) {
    console.error('Error generating order item nameplate preview:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to generate nameplate preview' },
      { status: 500 }
    );
  }
}
