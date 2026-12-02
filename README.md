# EcoSwap RVCE

**A Sustainable Student Marketplace for E-Waste Reduction and Resource Reuse**  
*"Give Products a Second Life."* • *"Reuse. Resell. Reduce E-Waste."*

EcoSwap RVCE is a non-profit, college-exclusive marketplace for **RV College of Engineering (RVCE)** students (`@rvce.edu.in`), built for **Vercel** (Frontend) + **Supabase** (Authentication, PostgreSQL with Row Level Security, Atomic RPC Order Transactions, and Image Storage).

---

## Tech Stack

- **Frontend & Hosting:** React 19, Vite, React Router DOM, Lucide React, CSS3 — deployed on **Vercel** (`vercel.json`)
- **Backend & Database:** **Supabase** (PostgreSQL + RLS + Atomic RPCs + Email Verification Auth + `product-images` Storage Bucket)

---

## Deploy Live on Vercel + Supabase (Step-by-Step)

### Step 1: Set Up Supabase (Free Tier)
1. Create a free account at [supabase.com](https://supabase.com/) and create a new project (e.g., `ecoswap-rvce`).
2. Open **SQL Editor** in your Supabase project, copy the entire contents of [`supabase/schema.sql`](supabase/schema.sql), and click **Run**.
   - This automatically creates all tables, `@rvce.edu.in` domain enforcement triggers, anti-admin-escalation triggers, RLS security policies, atomic `place_order` / `complete_order` / `cancel_order` RPC functions, and the `product-images` storage bucket.
3. Go to **Project Settings → API** and copy:
   - **Project URL** (`VITE_SUPABASE_URL`)
   - **anon public key** (`VITE_SUPABASE_ANON_KEY`)

### Step 2: Configure Local Environment (Optional Local Testing)
```bash
npm install
cp .env.example .env
# Paste VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY into .env
npm run dev
```

### Step 3: Deploy to Vercel & Get Your Live URL
1. Push this project folder to a **GitHub** repository.
2. Go to [vercel.com](https://vercel.com/) → **Add New Project** → import your GitHub repository.
3. Under **Environment Variables**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Click **Deploy**. Vercel builds `dist/` and gives you a live public URL (e.g. `https://ecoswap-rvce.vercel.app`).
5. **Important:** In Supabase Dashboard → **Authentication → URL Configuration**:
   - Set **Site URL** to your live Vercel URL (`https://your-project.vercel.app`).
   - Add `https://your-project.vercel.app/**` to **Redirect URLs** so email verification and password reset links redirect back to your Vercel site.

### Step 4: Index on Google Search Engine
1. Once your Vercel URL is live, open [Google Search Console](https://search.google.com/search-console).
2. Add your `https://your-project.vercel.app` URL as a **URL prefix** property and verify ownership (HTML tag or Google Analytics).
3. Use **URL Inspection → Request Indexing** on your homepage URL so Google crawls and indexes EcoSwap RVCE (`public/robots.txt` is already configured to allow indexing of the homepage while keeping private dashboards out of search results).

---

## Granting Admin Access

Users cannot promote themselves via the frontend or API (`trg_prevent_role_self_escalation` blocks role edits).  
To make a verified RVCE student an admin, run this in **Supabase SQL Editor**:

```sql
UPDATE public.users
SET role = 'admin'
WHERE email = 'your-admin@rvce.edu.in';
```
