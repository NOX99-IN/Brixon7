# Brixon7 SaaS Empire Next.js Boilerplate v1.4

## Architecture Overview
- Next.js App Router + TypeScript strict mode
- PostgreSQL + Drizzle ORM schema & migrations
- Razorpay order creation, HMAC signature verification & webhooks
- Role-based Customer & Admin dashboards

## Deployment Checklist
1. Set DATABASE_URL, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET
2. Run npx drizzle-kit push
3. Deploy to Vercel.
