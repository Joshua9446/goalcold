#!/bin/bash
# GoalCall Quick Start

echo "🎯 GoalCall MVP - Quick Start"
echo ""

# Step 1: Dependencies
echo "📦 Installing dependencies..."
npm install

# Step 2: Build test
echo "🏗️  Building project..."
npm run build

# Step 3: SQL schema
echo ""
echo "⚡ Next steps:"
echo "1. Go to https://app.supabase.com → Your project"
echo "2. Open SQL Editor"
echo "3. Copy & paste: scripts/supabase.sql"
echo "4. Execute ✓"
echo ""

# Step 4: Import courts
echo "5. Run: npm run import:madrid"
echo ""

# Step 5: Dev
echo "6. Start dev: npm run dev"
echo ""
echo "✅ Then open: http://localhost:3000"
