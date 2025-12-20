import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
    try {
        const { game, filename } = await request.json();

        const jsonString = JSON.stringify(game, null, 2);
        const safeName = (filename || 'game').replace(/[\\/:*?"<>|]/g, '_').trim();
        const finalFilename = safeName.endsWith('.json') ? safeName : `${safeName}.json`;

        return new NextResponse(jsonString, {
            status: 200,
            headers: {
                'Content-Type': 'application/json',
                'Content-Disposition': `attachment; filename="${finalFilename}"`,
            },
        });
    } catch (error) {
        console.error('Export error:', error);
        return NextResponse.json({ error: 'Export failed' }, { status: 500 });
    }
}
