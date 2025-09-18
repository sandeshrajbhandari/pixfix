# PixFix - AI Photo Editor

PixFix is a modern web application that uses AI to enhance your photos. Upload a photo and let AI fix your pose, lighting, and more using Google's Gemini AI.

## Features

- **Multiple Upload Methods**: Drag & drop, file picker, or paste with Cmd+V
- **Quick Templates**: Pre-defined pose, lighting, and accessory options
- **Custom Instructions**: Write your own editing prompts
- **Real-time Processing**: See your edited photo instantly
- **Download Results**: Save your enhanced photos

## Getting Started

### Prerequisites

- Node.js 18+ 
- pnpm (or npm/yarn)
- Google API key with Gemini access

### Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd pixfix
```

2. Install dependencies:
```bash
pnpm install
```

3. Set up environment variables:
Create a `.env.local` file in the root directory:
```bash
GEMINI_API_KEY=your_GEMINI_API_KEY_here
```

4. Run the development server:
```bash
pnpm dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

1. **Upload a Photo**: Drag and drop an image, click to browse, or paste with Cmd+V
2. **Choose Templates**: Select from pose, lighting, and accessory templates
3. **Add Custom Instructions**: Write specific editing instructions
4. **Fix Your Photo**: Click "Fix My Photo" to process with AI
5. **Download**: Save your enhanced photo

## API Setup

To use the Gemini AI features, you'll need to:

1. Get a Google API key from [Google AI Studio](https://aistudio.google.com/)
2. Enable the Gemini API
3. Add your API key to the `.env.local` file

## Tech Stack

- **Next.js 15** - React framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Google Gemini AI** - Image processing
- **Lucide React** - Icons

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is open source and available under the [MIT License](LICENSE).
