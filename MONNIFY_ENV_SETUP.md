# Monnify Integration Environment Variables

## Required Variables

```bash
# Monnify API Credentials
MONNIFY_API_KEY=MK_PROD_93TXYS3NYE
MONNIFY_API_SECRET=9RF0AMBSLNN3MVBA89J9KD30YP5LL2M1
MONNIFY_ACCOUNT_NUMBER=8048998487

# Optional
MONNIFY_CONTRACT_CODE=723057627407
MONNIFY_BASE_URL=https://api.monnify.com
```

## Deployment Instructions

### Docker/Local Development
Create a `.env.local` file in your project root:
```bash
MONNIFY_API_KEY=your_api_key
MONNIFY_API_SECRET=your_api_secret
MONNIFY_ACCOUNT_NUMBER=your_account_number
MONNIFY_CONTRACT_CODE=your_contract_code
MONNIFY_BASE_URL=https://api.monnify.com
```

Then run:
```bash
docker run --env-file .env.local your-app-image
```

### Vercel Deployment
1. Go to your Vercel project settings
2. Navigate to "Environment Variables"
3. Add each variable:
   - MONNIFY_API_KEY
   - MONNIFY_API_SECRET
   - MONNIFY_ACCOUNT_NUMBER
   - MONNIFY_CONTRACT_CODE
   - MONNIFY_BASE_URL

### AWS/Lambda
Set as Lambda environment variables in your function configuration.

### Heroku
```bash
heroku config:set MONNIFY_API_KEY=your_api_key
heroku config:set MONNIFY_API_SECRET=your_api_secret
heroku config:set MONNIFY_ACCOUNT_NUMBER=your_account_number
heroku config:set MONNIFY_CONTRACT_CODE=your_contract_code
heroku config:set MONNIFY_BASE_URL=https://api.monnify.com
```

### DigitalOcean App Platform
Add as environment variables in your app specification YAML:
```yaml
env:
  - key: MONNIFY_API_KEY
    value: your_api_key
  - key: MONNIFY_API_SECRET
    value: your_api_secret
  - key: MONNIFY_ACCOUNT_NUMBER
    value: your_account_number
```

## Testing Your Setup
The API will validate that all required variables are set when you try to create a virtual account. If any are missing, you'll get a clear error message listing which ones.
