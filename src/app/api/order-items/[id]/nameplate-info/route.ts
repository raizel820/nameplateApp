/**
 * GET /api/order-items/[id]/nameplate-info
 * Fetch nameplate data for an order item (uses snapshot if available)
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getTodayDate, getCurrentYear } from '@/lib/nameplatePreviewUtils';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const orderItemId = params.id;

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
        order: {
          include: {
            customer: true,
          },
        },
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

    // Check if we have snapshots in the order
    const order = orderItem.order;

    if (order.snapshotCompany && order.snapshotPdfConfig) {
      // Use snapshot data
      try {
        company = JSON.parse(order.snapshotCompany);
        pdfConfig = JSON.parse(order.snapshotPdfConfig);
      } catch (error) {
        console.error('Error parsing snapshots, falling back to live data:', error);
      }
    }

    // If no snapshots or parsing failed, fetch live data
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

    // Get serial number from order item if available
    let serialNumber = '';
    if (orderItem.serialNumbers) {
      const serialNumbers = JSON.parse(orderItem.serialNumbers);
      if (serialNumbers && serialNumbers.length > 0) {
        serialNumber = serialNumbers[0];
      }
    }

    // Generate serial number if not available
    if (!serialNumber) {
      const year = getCurrentYear();
      serialNumber = `SN-${year}-0001`;
    }

    // Get manufacturing date (use order date if available)
    let manufacturingDate;
    if (order.date) {
      const date = new Date(order.date);
      manufacturingDate = `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
    } else {
      manufacturingDate = getTodayDate();
    }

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
      orderItem: {
        id: orderItem.id,
        serialNumbers: orderItem.serialNumbers,
      },
      company: {
        id: company.id,
        name: company.name,
        address: company.address,
        phoneNumbers: Array.isArray(company.phoneNumbers) ? company.phoneNumbers : (company.phoneNumbers ? JSON.parse(company.phoneNumbers) : []),
        emails: Array.isArray(company.emails) ? company.emails : (company.emails ? JSON.parse(company.emails) : []),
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
    console.error('Error fetching order item nameplate info:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch nameplate info' },
      { status: 500 }
    );
  }
}
