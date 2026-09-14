"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { Upload, Download, Wand2, Camera, Sun, Moon, Sparkles, X, AlertCircle, CheckCircle } from "lucide-react";
import {
  getFileFormatInfo,
  isFileFormatSupported,
  validateFileSize,
  getAcceptedFileTypes,
  formatFileSize,
  getSupportedFormatsList,
  convertToSupportedFormat
} from "@/lib/file-utils";

interface Template {
  id: string;
  name: string;
  prompt: string;
  icon: React.ReactNode;
}

const poseTemplates: Template[] = [
  { id: "professional", name: "Professional", prompt: "professional headshot pose with confident expression", icon: "👔" },
  { id: "casual", name: "Casual", prompt: "relaxed casual pose with natural smile", icon: "😊" },
  { id: "creative", name: "Creative", prompt: "artistic creative pose with dynamic angle", icon: "🎨" },
  { id: "portrait", name: "Portrait", prompt: "classic portrait pose looking at camera", icon: "📸" },
];

const lightingTemplates: Template[] = [
  { id: "natural", name: "Natural Light", prompt: "soft natural lighting", icon: <Sun className="w-4 h-4" /> },
  { id: "studio", name: "Studio Light", prompt: "professional studio lighting", icon: <Camera className="w-4 h-4" /> },
  { id: "golden", name: "Golden Hour", prompt: "warm golden hour lighting", icon: <Sun className="w-4 h-4" /> },
  { id: "dramatic", name: "Dramatic", prompt: "dramatic lighting with shadows", icon: <Moon className="w-4 h-4" /> },
];

const accessoryTemplates: Template[] = [
  { id: "none", name: "No Accessories", prompt: "no accessories, clean look", icon: "✨" },
  { id: "glasses", name: "Glasses", prompt: "stylish glasses", icon: "👓" },
  { id: "hat", name: "Hat", prompt: "fashionable hat", icon: "🎩" },
  { id: "jewelry", name: "Jewelry", prompt: "elegant jewelry", icon: "💎" },
];

export default function PixFix() {
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [editedImage, setEditedImage] = useState<string | null>(null);
  const [customPrompt, setCustomPrompt] = useState("");
  const [selectedTemplates, setSelectedTemplates] = useState({
    pose: "",
    lighting: "",
    accessory: "",
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [fileInfo, setFileInfo] = useState<{ name: string; size: string; format: string } | null>(null);
  const [isConverting, setIsConverting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = useCallback(async (file: File) => {
    // Clear previous errors and file info
    setFileError(null);
    setFileInfo(null);

    // Validate file format
    const formatInfo = getFileFormatInfo(file.type);
    if (!formatInfo) {
      setFileError('Unsupported file format. Please use a supported image format.');
      return;
    }

    // Validate file size
    const sizeValidation = validateFileSize(file);
    if (!sizeValidation.isValid) {
      setFileError(sizeValidation.error || 'Invalid file');
      return;
    }

    // Set file info
    setFileInfo({
      name: file.name,
      size: formatFileSize(file.size),
      format: formatInfo.description
    });

    try {
      let fileToProcess = file;

      // Convert unsupported formats to PNG
      if (!isFileFormatSupported(file.type)) {
        setIsConverting(true);
        try {
          fileToProcess = await convertToSupportedFormat(file);
          setFileInfo(prev => prev ? {
            ...prev,
            format: 'PNG Image (converted)'
          } : null);
        } catch (conversionError) {
          setFileError('Failed to convert image format. Please try a different file.');
          setIsConverting(false);
          return;
        }
        setIsConverting(false);
      }

      // Read the file
      const reader = new FileReader();
      reader.onload = (e) => {
        setOriginalImage(e.target?.result as string);
        setEditedImage(null);
      };
      reader.readAsDataURL(fileToProcess);

    } catch (error) {
      setFileError('Failed to process file. Please try again.');
      console.error('File processing error:', error);
    }
  }, []);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  }, [handleFileUpload]);

  const handlePaste = useCallback((e: ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (items) {
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith("image/")) {
          const file = items[i].getAsFile();
          if (file) {
            handleFileUpload(file);
            break;
          }
        }
      }
    }
  }, [handleFileUpload]);

  useEffect(() => {
    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, [handlePaste]);

  const generatePrompt = () => {
    const templates = [
      selectedTemplates.pose,
      selectedTemplates.lighting,
      selectedTemplates.accessory,
    ].filter(Boolean);

    const templatePrompt = templates.length > 0
      ? `Apply these edits: ${templates.join(", ")}. `
      : "";

    return `${templatePrompt}${customPrompt}`.trim();
  };

  const handleEdit = async () => {
    if (!originalImage) return;

    setIsProcessing(true);
    try {
      const base64Data = originalImage.split(",")[1];
      const mimeType = originalImage.split(",")[0].split(":")[1].split(";")[0];
      const prompt = generatePrompt() || "Improve this photo with better lighting and pose";

      console.log("Sending image to API:", {
        mimeType,
        dataLength: base64Data.length,
        prompt
      });

      const response = await fetch("/api/edit-image", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          imageData: base64Data,
          mimeType,
          prompt,
        }),
      });

      const result = await response.json();

      if (result.success && result.imageData) {
        // Use the MIME type from the API response, or fall back to the original
        const responseMimeType = result.mimeType || mimeType;
        setEditedImage(`data:${responseMimeType};base64,${result.imageData}`);
      } else {
        console.error("Failed to edit image:", result.error);
      }
    } catch (error) {
      console.error("Error editing image:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleGenerateDT = async () => {
    if (!originalImage) return;

    setIsProcessing(true);
    try {
      const base64Data = originalImage.split(",")[1];
      const prompt = generatePrompt();

      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageData: base64Data, prompt }),
      });

      const result = await response.json();
      if (result.success && result.imageData) {
        const responseMimeType = result.mimeType || "image/png";
        setEditedImage(`data:${responseMimeType};base64,${result.imageData}`);
      } else {
        console.error("Failed to generate via DT backend:", result.error);
      }
    } catch (error) {
      console.error("Error generating via DT backend:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadImage = () => {
    if (editedImage) {
      const link = document.createElement("a");
      link.href = editedImage;

      // Extract the correct file extension from the MIME type
      const mimeType = editedImage.split(",")[0].split(":")[1].split(";")[0];
      const formatInfo = getFileFormatInfo(mimeType);
      const extension = formatInfo?.extension || 'jpg';

      link.download = `pixfix-edited.${extension}`;
      link.click();
    }
  };

  const resetImage = () => {
    setOriginalImage(null);
    setEditedImage(null);
    setCustomPrompt("");
    setSelectedTemplates({ pose: "", lighting: "", accessory: "" });
    setFileError(null);
    setFileInfo(null);
    setIsConverting(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
            PixFix
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Upload your photo and let AI fix your pose, lighting, and more
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Upload Section */}
          <div className="space-y-6">
            <div
              className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${dragActive
                ? "border-purple-500 bg-purple-50 dark:bg-purple-900/20"
                : "border-gray-300 dark:border-gray-600"
                }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              {originalImage ? (
                <div className="relative">
                  <img
                    src={originalImage}
                    alt="Original"
                    className="max-w-full h-auto rounded-lg shadow-lg"
                  />
                  <button
                    onClick={resetImage}
                    className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  {fileInfo && (
                    <div className="absolute bottom-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                      {fileInfo.name} • {fileInfo.size} • {fileInfo.format}
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-lg font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Drop your photo here
                  </p>
                  <p className="text-gray-500 dark:text-gray-400 mb-2">
                    or click to browse • or paste with Cmd+V
                  </p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mb-4">
                    Supported: {getSupportedFormatsList().join(', ')}
                  </p>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="bg-purple-600 text-white px-6 py-2 rounded-lg hover:bg-purple-700 transition-colors"
                  >
                    Choose File
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={getAcceptedFileTypes()}
                    onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
                    className="hidden"
                  />
                </div>
              )}
            </div>

            {/* Error Display */}
            {fileError && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 flex items-start">
                <AlertCircle className="w-5 h-5 text-red-500 mr-3 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-red-800 dark:text-red-200 font-medium">File Error</p>
                  <p className="text-red-700 dark:text-red-300 text-sm mt-1">{fileError}</p>
                </div>
              </div>
            )}

            {/* Conversion Status */}
            {isConverting && (
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 flex items-center">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-3"></div>
                <p className="text-blue-800 dark:text-blue-200">Converting image format...</p>
              </div>
            )}

            {/* Templates */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Quick Templates
              </h3>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Pose
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {poseTemplates.map((template) => (
                    <button
                      key={template.id}
                      onClick={() => setSelectedTemplates(prev => ({
                        ...prev,
                        pose: prev.pose === template.prompt ? "" : template.prompt
                      }))}
                      className={`p-3 rounded-lg border text-left transition-colors ${selectedTemplates.pose === template.prompt
                        ? "border-purple-500 bg-purple-50 dark:bg-purple-900/20"
                        : "border-gray-200 dark:border-gray-600 hover:border-gray-300"
                        }`}
                    >
                      <span className="text-lg mr-2">{template.icon}</span>
                      {template.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Lighting
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {lightingTemplates.map((template) => (
                    <button
                      key={template.id}
                      onClick={() => setSelectedTemplates(prev => ({
                        ...prev,
                        lighting: prev.lighting === template.prompt ? "" : template.prompt
                      }))}
                      className={`p-3 rounded-lg border text-left transition-colors flex items-center ${selectedTemplates.lighting === template.prompt
                        ? "border-purple-500 bg-purple-50 dark:bg-purple-900/20"
                        : "border-gray-200 dark:border-gray-600 hover:border-gray-300"
                        }`}
                    >
                      <span className="mr-2">{template.icon}</span>
                      {template.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Accessories
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {accessoryTemplates.map((template) => (
                    <button
                      key={template.id}
                      onClick={() => setSelectedTemplates(prev => ({
                        ...prev,
                        accessory: prev.accessory === template.prompt ? "" : template.prompt
                      }))}
                      className={`p-3 rounded-lg border text-left transition-colors ${selectedTemplates.accessory === template.prompt
                        ? "border-purple-500 bg-purple-50 dark:bg-purple-900/20"
                        : "border-gray-200 dark:border-gray-600 hover:border-gray-300"
                        }`}
                    >
                      <span className="text-lg mr-2">{template.icon}</span>
                      {template.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Custom Prompt */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Custom Instructions
              </label>
              <textarea
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="Describe how you want to edit your photo..."
                className="w-full p-3 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                rows={3}
              />
            </div>

            <button
              onClick={handleEdit}
              disabled={!originalImage || isProcessing}
              className="w-full bg-purple-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
            >
              {isProcessing ? (
                <>
                  <Wand2 className="w-5 h-5 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Wand2 className="w-5 h-5 mr-2" />
                  Fix My Photo
                </>
              )}
            </button>

            <button
              onClick={handleGenerateDT}
              disabled={!originalImage || isProcessing}
              className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
            >
              {isProcessing ? (
                <>
                  <Wand2 className="w-5 h-5 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Wand2 className="w-5 h-5 mr-2" />
                  Generate (DT)
                </>
              )}
            </button>
          </div>

          {/* Result Section */}
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Result
            </h3>

            <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 text-center min-h-[400px] flex items-center justify-center">
              {editedImage ? (
                <div className="relative">
                  <img
                    src={editedImage}
                    alt="Edited"
                    className="max-w-full h-auto rounded-lg shadow-lg"
                  />
                  <button
                    onClick={downloadImage}
                    className="absolute bottom-4 right-4 bg-green-600 text-white p-2 rounded-full hover:bg-green-700 transition-colors"
                    title="Download"
                  >
                    <Download className="w-5 h-5" />
                  </button>
                </div>
              ) : (
                <div className="text-gray-500 dark:text-gray-400">
                  <Sparkles className="w-12 h-12 mx-auto mb-4" />
                  <p>Your edited photo will appear here</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
