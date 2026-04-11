import { NextRequest, NextResponse } from 'next/server'

/**
 * Gemini API endpoint for finding nearby doctors
 * Uses Google Gemini to search for nearby doctors with Google Maps data
 */
export async function POST(request: NextRequest) {
  try {
    const { query, location, latitude, longitude } = await request.json()

    console.log('[Gemini] ============ NEW REQUEST ============')
    console.log('[Gemini] Query:', query)
    console.log('[Gemini] Location:', location)
    console.log('[Gemini] Coordinates:', { latitude, longitude })

    const geminiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY

    if (!geminiKey) {
      console.error('[Gemini] API key not configured')
      return NextResponse.json(
        {
          error: 'Gemini API key not configured',
          code: 'NO_API_KEY',
        },
        { status: 500 }
      )
    }

    if (!query) {
      return NextResponse.json(
        { error: 'Query parameter is required' },
        { status: 400 }
      )
    }

    // Prepare Gemini prompt
    const prompt = `You are a medical assistant. Find nearby doctors and hospitals for the user.

User Location: ${location || `Latitude: ${latitude}, Longitude: ${longitude}`}
Search Query: ${query}

Please provide nearby doctors/hospitals with:
1. Name of the facility
2. Address (if available)
3. Estimated distance
4. Type of facility (Hospital, Clinic, Medical Center, etc.)
5. Any notable specialties or departments

Format your response as JSON with this structure:
{
  "results": [
    {
      "place_name": "Hospital/Clinic Name",
      "formatted_address": "Full Address",
      "distance_km": 2.5,
      "type": "Hospital",
      "specialties": ["General", "Emergency"],
      "phone": "+91-XXXXXXXXX (if known)"
    }
  ]
}

Provide at least 3-5 nearby facilities if possible. Use your knowledge of India's healthcare system and real facilities.`

    console.log('[Gemini] Sending request to Gemini API...')

    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': geminiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: prompt,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1024,
        },
      }),
    })

    console.log('[Gemini] Response status:', response.status)

    const geminiData = await response.json()

    if (!response.ok) {
      console.error('[Gemini] API Error:', geminiData)
      return NextResponse.json(
        {
          error: 'Gemini API returned an error',
          details: geminiData,
        },
        { status: response.status }
      )
    }

    // Extract the response text
    const responseText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text || ''
    console.log('[Gemini] Raw response (first 200 chars):', responseText.substring(0, 200))

    // Try to parse JSON from response
    let parsedData: any = null
    try {
      // Try to extract JSON from the response text
      const jsonMatch = responseText.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        parsedData = JSON.parse(jsonMatch[0])
        console.log('[Gemini] Successfully parsed JSON response')
      }
    } catch (parseError) {
      console.warn('[Gemini] Could not parse JSON from response, will return raw text')
    }

    if (parsedData && parsedData.results) {
      console.log('[Gemini] ✓ Found', parsedData.results.length, 'results')
      return NextResponse.json(parsedData)
    } else {
      // Return as fallback format
      console.log('[Gemini] Returning response in fallback format')
      return NextResponse.json({
        results: [],
        rawResponse: responseText,
        message: 'Raw response from Gemini',
      })
    }
  } catch (error) {
    console.error('[Gemini] ==================')
    console.error('[Gemini] EXCEPTION CAUGHT')
    console.error('[Gemini] ==================')
    console.error('[Gemini] Error:', error instanceof Error ? error.message : String(error))
    console.error('[Gemini] Stack:', error instanceof Error ? error.stack : 'N/A')

    return NextResponse.json(
      {
        error: 'Server error while searching for doctors',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}
