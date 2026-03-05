/**
 * DELETE /api/spec-definitions/clear-all
 * Clear all spec-related data (SpecDefinition, ModelSpec, and optionally SpecTemplate)
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function DELETE(request: NextRequest) {
  try {
    // Check if user wants to clear templates as well
    const { searchParams } = new URL(request.url);
    const clearTemplates = searchParams.get('clearTemplates') === 'true';

    // Delete all ModelSpec records (these link specs to models)
    // These should cascade when models are deleted, but let's be explicit
    const modelSpecsDeleted = await db.modelSpec.deleteMany({});

    // Delete all SpecDefinition records
    const specDefinitionsDeleted = await db.specDefinition.deleteMany({});

    let specTemplatesDeleted = { count: 0 };
    if (clearTemplates) {
      // Delete all SpecTemplate records
      specTemplatesDeleted = await db.specTemplate.deleteMany({});
    }

    return NextResponse.json({
      success: true,
      message: 'All spec data cleared successfully',
      deleted: {
        modelSpecs: modelSpecsDeleted.count,
        specDefinitions: specDefinitionsDeleted.count,
        specTemplates: specTemplatesDeleted.count,
      },
    });
  } catch (error: any) {
    console.error('Error clearing spec data:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to clear spec data' },
      { status: 500 }
    );
  }
}
