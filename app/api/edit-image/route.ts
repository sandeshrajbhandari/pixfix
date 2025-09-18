import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";
import { getFileFormatInfo } from "@/lib/file-utils";

export async function POST(request: NextRequest) {
    try {
        const { imageData, prompt, mimeType } = await request.json();

        if (!imageData || !prompt) {
            return NextResponse.json(
                { error: "Image data and prompt are required" },
                { status: 400 }
            );
        }

        // Determine the MIME type to use
        let detectedMimeType = mimeType || "image/png";
        console.log('mimeType', mimeType)
        // If we have a data URL, try to extract the MIME type
        if (imageData.startsWith("data:")) {
            const mimeMatch = imageData.match(/^data:([^;]+);/);
            if (mimeMatch) {
                detectedMimeType = mimeMatch[1];
            }
        }

        // Validate the MIME type
        const formatInfo = getFileFormatInfo(detectedMimeType);
        if (!formatInfo || !formatInfo.isSupported) {
            return NextResponse.json(
                { error: `Unsupported image format: ${detectedMimeType}` },
                { status: 400 }
            );
        }

        console.log("Processing image with MIME type:", detectedMimeType, "Format info:", formatInfo);

        const ai = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY,
        });

        // Extract base64 data if it's a data URL
        let base64Data = imageData;
        if (imageData.startsWith("data:")) {
            base64Data = imageData.split(",")[1];
        }

        const promptData = [
            { text: prompt },
            {
                inlineData: {
                    mimeType: detectedMimeType,
                    data: base64Data,
                },
            },
        ];

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-image-preview",
            contents: promptData,
        });

        if (!response.candidates || response.candidates.length === 0) {
            return NextResponse.json(
                { error: "No response from AI" },
                { status: 500 }
            );
        }

        const candidate = response.candidates[0];
        if (!candidate.content || !candidate.content.parts || candidate.content.parts.length === 0) {
            return NextResponse.json(
                { error: "Invalid response structure from AI" },
                { status: 500 }
            );
        }

        const result = candidate.content.parts[0];

        if (result.inlineData) {
            return NextResponse.json({
                success: true,
                imageData: result.inlineData.data,
                mimeType: detectedMimeType, // Include the MIME type in response
            });
        } else if (result.text) {
            return NextResponse.json({
                success: true,
                text: result.text,
            });
        } else {
            return NextResponse.json(
                { error: "No valid response from AI" },
                { status: 500 }
            );
        }
    } catch (error) {
        console.error("Error processing image:", error);
        return NextResponse.json(
            { error: "Failed to process image" },
            { status: 500 }
        );
    }
}
