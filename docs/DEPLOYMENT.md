# Deployment Guide

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         Internet                                 │
└─────────────────────────────────────────────────────────────────┘
                    │                           │
                    ▼                           ▼
    ┌───────────────────────────┐   ┌───────────────────────────┐
    │         Vercel            │   │        Railway            │
    │   (Frontend - Next.js)    │   │   (Backend - NestJS)      │
    │   https://your-app.vercel │   │   https://api.railway.app │
    └───────────────────────────┘   └───────────────────────────┘
                                                │
                                                ▼
                                    ┌───────────────────────────┐
                                    │    Neon PostgreSQL        │
                                    │   (Serverless Database)   │
                                    └───────────────────────────┘
```

## Prerequisites

- GitHub account (for CI/CD)
- Vercel account
- Railway account
- Neon account (or Supabase/Railway PostgreSQL)

## Step 1: Database Setup (Neon)

1. Go to [neon.tech](https://neon.tech) and create a new project
2. Create a database named `alpha_risk`
3. Copy the connection string:
   ```
   postgresql://user:pass@ep-xxx.region.aws.neon.tech/alpha_risk?sslmode=require
   ```

4. Run migrations:
   ```bash
   DATABASE_URL="your-neon-url" pnpm migrate
   ```

## Step 2: Backend Deployment (Railway)

### Option A: Deploy via Railway Dashboard

1. Go to [railway.app](https://railway.app)
2. Click "New Project" → "Deploy from GitHub repo"
3. Select your repository
4. Configure the service:
   - **Root Directory**: `/` (monorepo root)
   - **Build Command**: `pnpm install && npx prisma generate --schema=libs/shared/db/prisma/schema.prisma && npx nx build api-app`
   - **Start Command**: `node dist/apps/api-app/main.js`

5. Add environment variables:
   ```
   DATABASE_URL=your-neon-connection-string
   PORT=4000
   NODE_ENV=production
   CORS_ORIGIN=https://your-frontend.vercel.app
   ```

6. Generate a domain (e.g., `alpha-risk-api.railway.app`)

### Option B: Deploy via Railway CLI

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Initialize project
railway init

# Link to existing project or create new
railway link

# Deploy
railway up
```

## Step 3: Frontend Deployment (Vercel)

### Option A: Deploy via Vercel Dashboard

1. Go to [vercel.com](https://vercel.com)
2. Click "Add New Project" → Import from GitHub
3. Select your repository
4. Configure:
   - **Framework Preset**: Next.js
   - **Root Directory**: `apps/frontend-app`
   - **Build Command**: `cd ../.. && pnpm install && npx nx build frontend-app`
   - **Output Directory**: `.next`

5. Add environment variables:
   ```
   NEXT_PUBLIC_API_URL=https://alpha-risk-api.railway.app/api
   ```

6. Deploy!

### Option B: Deploy via Vercel CLI

```bash
# Install Vercel CLI
npm install -g vercel

# Login
vercel login

# Deploy (from project root)
vercel --prod
```

## Step 4: Configure CORS

After both services are deployed, update the Railway environment variable:

```
CORS_ORIGIN=https://your-app.vercel.app
```

## Environment Variables Reference

### Backend (Railway)

| Variable | Description | Example |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://...` |
| `PORT` | Server port | `4000` |
| `NODE_ENV` | Environment | `production` |
| `CORS_ORIGIN` | Frontend URL | `https://app.vercel.app` |
| `LOG_LEVEL` | Logging level | `info` |

### Frontend (Vercel)

| Variable | Description | Example |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | Backend API URL | `https://api.railway.app/api` |

## CI/CD Pipeline

### Automatic Deployments

- **Vercel**: Auto-deploys on push to `main` branch
- **Railway**: Auto-deploys on push to `main` branch

### Branch Previews

- **Vercel**: Creates preview deployments for PRs
- **Railway**: Can be configured for PR environments

## Monitoring & Logs

### Railway
```bash
# View logs
railway logs

# Open dashboard
railway open
```

### Vercel
- View logs in Vercel Dashboard → Deployments → Functions tab

## Troubleshooting

### Database Connection Issues

1. Ensure SSL is enabled: `?sslmode=require`
2. Check if IP is whitelisted (if using Supabase)
3. Verify connection string format

### Build Failures

1. Check Node.js version compatibility
2. Ensure all dependencies are installed
3. Verify Prisma client is generated

### CORS Errors

1. Verify `CORS_ORIGIN` matches frontend URL exactly
2. Include protocol: `https://` not just domain
3. No trailing slash

## Cost Estimation

| Service | Free Tier | Paid |
|---------|-----------|------|
| Vercel | 100GB bandwidth, Serverless | $20/mo Pro |
| Railway | $5 credit/mo | Pay as you go |
| Neon | 0.5GB storage, 190 compute hours | $19/mo Pro |

## Security Checklist

- [ ] Enable HTTPS (automatic on Vercel/Railway)
- [ ] Set secure CORS origin
- [ ] Use environment variables for secrets
- [ ] Enable database SSL
- [ ] Set up rate limiting
- [ ] Configure health checks
