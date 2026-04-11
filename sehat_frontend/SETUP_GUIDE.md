# Sehat AI - Project Setup Guide

Welcome! This is a clean copy of the Sehat AI project without dependencies. Here's how to get it running.

## Prerequisites

Make sure you have these installed:
- **Node.js** (v18 or higher) - Download from https://nodejs.org/
- **npm** or **pnpm** (comes with Node.js or install pnpm separately)

## Installation Steps

### 1. Install Dependencies

```bash
# Using npm
npm install

# OR using pnpm (recommended, faster)
npm install -g pnpm
pnpm install
```

### 2. Environment Variables

The `.env.local` file is included with the necessary API keys. However, you should:

✅ **Already configured:**
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase database
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase authentication
- `NEXT_PUBLIC_GEMINI_API_KEY` - Google Gemini AI (for doctor search)
- `NEXT_PUBLIC_MAPPLS_API_KEY` - Mappls API (legacy, not currently used)

### 3. Start Development Server

```bash
npm run dev
# OR
pnpm dev
```

The server will start at **http://localhost:3000** (or next available port)

## Project Structure

```
sehat_ai_clean/
├── app/                 # Next.js app directory
│   ├── api/            # API routes (Gemini doctor search)
│   ├── chat/           # Chat interface
│   ├── bmi/            # BMI calculator
│   ├── doctor/         # Doctor dashboard
│   ├── find-nearby-doctor/  # <-- Main feature
│   ├── health-tips/    # Health tips
│   └── ...
├── components/         # React components
│   ├── find-nearby-doctor.tsx  # Doctor search component
│   ├── ui/            # UI component library
│   └── ...
├── hooks/             # Custom React hooks
├── lib/               # Utility functions
├── public/            # Static assets
└── styles/            # Global CSS
```

## Key Features

### 1. **Find Nearby Doctors** 
   - Path: `/find-nearby-doctor`
   - Uses Gemini AI to search for nearby hospitals/clinics
   - Location-based search
   - Shows distance and specialties

### 2. **Chat Interface**
   - Path: `/chat`
   - AI-powered health assistant

### 3. **BMI Calculator**
   - Path: `/bmi`
   - Simple health metrics

### 4. **Doctor Dashboard**
   - Path: `/doctor/dashboard`
   - For doctors to view reports

## Build for Production

```bash
npm run build
npm run start
```

## Troubleshooting

### Issue: Port 3000 is in use
**Solution:** The dev server will automatically use the next available port (3001, 3002, etc.)

### Issue: Dependencies not installing
```bash
# Clear cache and reinstall
rm -r node_modules
npm install
```

### Issue: .env.local not found
**Solution:** Make sure `.env.local` exists in the root directory with the necessary API keys.

### Issue: Gemini API errors
**Solution:** Verify the `NEXT_PUBLIC_GEMINI_API_KEY` is valid in `.env.local`

## Technologies Used

- **Framework:** Next.js 16.2.0 (React)
- **Language:** TypeScript
- **Styling:** Tailwind CSS + shadcn/ui
- **Backend:** Supabase (Authentication & Database)
- **AI:** Google Gemini
- **Maps:** Google Maps (for location display)

## Notes

- This is a hackathon project
- The `.env.local` contains sensitive API keys - keep it secure!
- Do not commit `.env.local` to public repositories
- The project uses Turbopack for faster builds

## Support

If you encounter any issues, check:
1. Node.js version: `node --version`
2. npm version: `npm --version`
3. Dependencies installed: `npm list` (should show no errors)
4. Dev server logs: Check the terminal output for error messages

---

**Happy coding!** 🚀
