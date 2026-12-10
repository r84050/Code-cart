# Deploy steps
1. Edit site.json (business details) and products.json (6-8 products). Put each zip in files/.
2. Push to GitHub, import in Netlify (build settings are in netlify.toml).
3. Netlify > Site settings > Environment variables: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, AUTH_SECRET (any long random string).
4. Test with Razorpay test keys first, then switch to live keys.
5. Optional Google sign-in: create an OAuth Web client in Google Cloud Console, add your site URL as an authorized JavaScript origin, set GOOGLE_CLIENT_ID in Netlify, then redeploy.
